import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout"; // Corrected path alias to relative import
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type File = { id: string; name: string; url: string; createdat: string }; // Added createdAt to type

function InvoiceExtract() {
  const { toast } = useToast();
  const [filelink, setFilelink] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  // Fetch saved files on component mount
  useEffect(() => {
    async function fetchFiles() {
      try {
        // Fetch files from the custom API route
      const res = await fetch("https://homeavatardomain.zeabur.app/api/get-files");

        if (!res.ok) throw new Error("Failed to load files from server.");
        
        const data: File[] = await res.json();
        setFiles(data);
      } catch (err) {
        // Log error for debugging but use toast for user feedback
        console.error("Fetch files error:", err);
        toast({
          title: "Error",
          description: "Failed to load saved files.",
          variant: "destructive",
        });
      }
    }
    fetchFiles();
  }, [toast]); // Include toast in dependency array for completeness

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!filelink.trim()) {
      toast({
        title: "Folder link required",
        description: "Please enter a Google Drive folder link.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Call external service
      const response = await fetch(
        "https://hook.eu1.make.com/356eu0c8uho119wreg1vfkc6dlvbuh6q",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filelink }),
        }
      );
      if (!response.ok) {
        throw new Error(`External service failed with status ${response.status}`);
      }

      // 2. Parse the response as JSON (REQUIRES external hook to return JSON)
    const responseText = await response.text();
  
// Now parse manually — e.g. split on the URL:
const urlMatch = responseText.match(/https:\/\/\S+/);
if (!urlMatch) throw new Error("URL not found");
const url = urlMatch[0];
const namePart = responseText.replace(url, "").trim();
// Clean name (remove any leading slash / whitespace)
const cleanName = namePart.replace(/^\//, "").trim();

if (!cleanName || !url) {
   throw new Error("Parsed name or url invalid");
}

const saveRes = await fetch("https://homeavatardomain.zeabur.app/api/save-file", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: cleanName, url }),
});
      
      // The API should return 400 if name/url are missing, which triggers this error
      if (!saveRes.ok) {
        const errorBody = await saveRes.json();
        throw new Error(`Failed to save file to DB: ${errorBody.message || 'Unknown error'}`);
      }

      const savedFile: File = await saveRes.json();

      // Update UI with the new file
      setFiles((prev) => [savedFile, ...prev]);

      toast({
        title: "Success",
        description: "Spreadsheet saved successfully!",
      });

      setFilelink("");
    } catch (error) {
      console.error("Submission error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Something went wrong.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-8 max-w-4xl  text-muted-foreground">
        <h1 className="text-3xl font-bold text-gray-800">Invoice Extractor</h1>
        <p className="text-gray-600 mt-2">Submit a Google Drive folder link to start invoice processing.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label htmlFor="drive-link" className="block font-medium text-gray-700">Google Drive Folder Link</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              id="drive-link"
              type="url"
              placeholder="Paste Google Drive folder link (e.g., https://drive.google.com/drive/folders/...)"
              value={filelink}
              onChange={(e) => setFilelink(e.target.value)}
              disabled={isSubmitting}
              className="h-12 flex-grow border-gray-300 focus:border-blue-500 transition duration-150"
            />
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="group-hover:translate-x-1 transition-transform"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting...
                </>
              ) : (
                "Submit"
              )}
            </Button>
          </div>
        </form>

        <h2 className="text-2xl font-bold mt-12 text-gray-800">Generated Reports</h2>

        {/* Display cards */}
        {files.length === 0 ? (
          <p className="mt-4 text-gray-500 italic">No reports generated yet. Submit a folder link above!</p>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4">
            {files.map((file) => (
              <a
                key={file.id}
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-5 border border-gray-200 rounded-xl shadow-sm hover:shadow-lg bg-white transition duration-200 ease-in-out transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 truncate pr-4">{file.name}</h3>
                    <span className="text-blue-600 font-medium whitespace-nowrap">
                        Open Spreadsheet &rarr;
                    </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                    Generated on: {new Date(file.createdat).toLocaleDateString()}
                </p>
              </a>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default InvoiceExtract;
