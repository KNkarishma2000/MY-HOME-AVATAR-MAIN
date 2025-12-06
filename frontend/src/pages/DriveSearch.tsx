import { useState, useEffect, useRef } from "react";
import { Search, Folder, FileText, ExternalLink, Loader2, LogOut, LogIn } from "lucide-react";
import { gapi } from "gapi-script";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import DashboardLayout from "@/components/DashboardLayout";
import { useToast } from "@/hooks/use-toast";

// ====================================================================
// === CONFIGURATION ===
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY;

const DISCOVERY_DOCS = ["https://www.googleapis.com/discovery/v1/apis/drive/v3/rest"];
const SCOPE = "https://www.googleapis.com/auth/drive.metadata.readonly";

interface SearchResult {
  id: string;
  name: string;
  type: "file" | "folder";
  modifiedTime: string;
  webViewLink: string;
  parentName?: string; // <-- added parent folder
}

// ====================================================================
// === COMPONENT ===
const DriveSearch = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const { toast } = useToast();

  // --- GIS Token Client Ref ---
  const tokenClientRef = useRef<google.accounts.oauth2.TokenClient | null>(null);

  // --- Load gapi and init TokenClient ---
  useEffect(() => {
    const initializeGapi = async () => {
      await new Promise<void>((resolve) => {
        gapi.load("client", resolve);
      });

      await gapi.client.init({
        apiKey: API_KEY,
        discoveryDocs: DISCOVERY_DOCS,
      });

      if (window.google) {
        tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPE,
          callback: (tokenResponse) => {
            if (tokenResponse.access_token) {
              gapi.client.setToken({ access_token: tokenResponse.access_token });
              setIsAuthorized(true);
              setUserName("Google User");
              localStorage.setItem("gdrive_access_token", tokenResponse.access_token);
            }
          },
        });

        // Silent login
        const savedToken = localStorage.getItem("gdrive_access_token");
        if (savedToken) {
          gapi.client.setToken({ access_token: savedToken });
          setIsAuthorized(true);
          setUserName("Google User");
        }
      }

      setIsLoadingAuth(false); // Done initializing
    };

    initializeGapi();
  }, []);

  // --- Authorization Handlers ---
  const handleAuthClick = () => {
    if (tokenClientRef.current) {
      if (!isAuthorized) {
        tokenClientRef.current.requestAccessToken({ prompt: "consent" });
      }
    } else {
      toast({ title: "Google token client not initialized", variant: "destructive" });
    }
  };

  const handleSignoutClick = () => {
    gapi.client.setToken({ access_token: "" });
    localStorage.removeItem("gdrive_access_token");
    setIsAuthorized(false);
    setUserName(null);
    setResults([]);
    setHasSearched(false);
  };

  // --- Drive Search ---
  const getFolderName = async (folderId: string) => {
  try {
    const res = await gapi.client.drive.files.get({
      fileId: folderId,
      fields: "id, name",
    });
    return res.result.name || "";
  } catch (err) {
    console.error("Failed to fetch parent folder name:", err);
    return "";
  }
};

const searchDrive = async (query: string): Promise<SearchResult[]> => {
  if (!isAuthorized) throw new Error("Please sign in first.");

  const q_param = `(name contains '${query}') and trashed = false`;

  const response = await gapi.client.drive.files.list({
    pageSize: 20,
    fields: "nextPageToken, files(id, name, mimeType, modifiedTime, webViewLink, parents)",
    q: q_param,
    spaces: "drive",
  });

  const files = response.result.files || [];

  // Fetch parent folder names for each file
  const results: SearchResult[] = [];
  for (const file of files) {
    let parentName = "";
    if (file.parents?.length) {
      // For simplicity, only take the first parent
      parentName = await getFolderName(file.parents[0]);
    }

    results.push({
      id: file.id!,
      name: file.name!,
      type: file.mimeType === "application/vnd.google-apps.folder" ? "folder" : "file",
      modifiedTime: file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : "N/A",
      webViewLink: file.webViewLink!,
      parentName,
    });
  }

  return results;
};

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!searchQuery.trim()) {
      toast({ title: "Please enter a search query", variant: "destructive" });
      return;
    }

    if (!isAuthorized) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to your Google Drive account first.",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    setHasSearched(true);

    try {
      const newResults = await searchDrive(searchQuery.trim());
      setResults(newResults);
      toast({ title: `Found ${newResults.length} result(s)` });
    } catch (err) {
      console.error(err);
      setResults([]);
      toast({ title: "Search failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setIsSearching(false);
    }
  };

  const handleOpenInDrive = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // ====================================================================

  return (
    <DashboardLayout>
      {isLoadingAuth ? (
        <div className="p-8 max-w-4xl text-center text-muted-foreground">
          Loading Google Drive...
        </div>
      ) : (
        <div className="p-8 max-w-4xl">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Google Drive Search</h1>
            <p className="text-muted-foreground mt-2">
              Search for files and folders in your connected Google Drive
            </p>
          </header>

          {/* Auth Buttons */}
          <div className="flex justify-between items-center mb-6">
            {userName && <p className="text-sm text-green-600">Signed in as: {userName}</p>}
            {!isAuthorized ? (
              <Button onClick={handleAuthClick} className="bg-green-600 hover:bg-green-700">
                <LogIn className="w-4 h-4 mr-2" /> Sign In to Drive
              </Button>
            ) : (
              <Button
                onClick={handleSignoutClick}
                variant="outline"
                className="text-red-500 border-red-500 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4 mr-2" /> Sign Out
              </Button>
            )}
          </div>

          <hr className="mb-8" />

          {/* Search Form */}
          <form onSubmit={handleSearch} className="mb-8">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search files and folders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12 text-base"
                  disabled={!isAuthorized}
                />
              </div>
              <Button type="submit" size="lg" disabled={isSearching || !isAuthorized}>
                {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : "Search"}
              </Button>
            </div>
          </form>

          {/* Results */}
          <div className="space-y-3">
            {isSearching && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-3 text-muted-foreground">Searching...</span>
              </div>
            )}

            {!isAuthorized && (
              <Card className="py-12 border-yellow-400/50 bg-yellow-50/20">
                <CardContent className="text-center">
                  <p className="font-semibold text-yellow-600">🔒 Google Drive Access Required</p>
                  <p className="text-muted-foreground mt-2">
                    Please click "Sign In to Drive" above to authorize access.
                  </p>
                </CardContent>
              </Card>
            )}

            {!isSearching && isAuthorized && hasSearched && results.length === 0 && (
              <Card className="py-12">
                <CardContent className="text-center">
                  <Search className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No results found for "{searchQuery}"</p>
                </CardContent>
              </Card>
            )}

            {!isSearching && isAuthorized && results.length > 0 && (
              <>
                <p className="text-sm text-muted-foreground mb-4">{results.length} result(s) found</p>
                {results.map((result) => (
                  <Card
                    key={result.id}
                    className="hover:shadow-md transition-all duration-200 hover:border-primary/30 cursor-pointer group"
                    onClick={() => handleOpenInDrive(result.webViewLink)}
                  >
                    <CardContent className="flex items-center p-4">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center mr-4 ${
                          result.type === "folder"
                            ? "bg-primary/10 text-primary"
                            : "bg-accent text-accent-foreground"
                        }`}
                      >
                        {result.type === "folder" ? <Folder className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{result.name}</p>
                        {result.parentName && (
                          <p className="text-sm text-muted-foreground truncate">{result.parentName}</p>
                        )}
                        <p className="text-sm text-muted-foreground">Modified: {result.modifiedTime}</p>
                      </div>

                      <ExternalLink className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </CardContent>
                  </Card>
                ))}
              </>
            )}

            {!hasSearched && isAuthorized && (
              <Card className="py-12">
                <CardContent className="text-center">
                  <Search className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">Enter a search term to find files</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default DriveSearch;
