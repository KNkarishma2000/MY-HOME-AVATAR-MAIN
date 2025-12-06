import { useState, useCallback } from "react";
import { Upload, FileSpreadsheet, Download, CheckCircle, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import DashboardLayout from "@/components/DashboardLayout";
import { useToast } from "@/hooks/use-toast";

interface UploadedFile {
  name: string;
  size: number;
  status: "pending" | "processing" | "completed" | "error";
  progress: number;
}

const Attendance = () => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const processFile = (file: UploadedFile, index: number) => {
    // Simulate file processing
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setFiles((prev) =>
        prev.map((f, i) =>
          i === index
            ? {
                ...f,
                progress,
                status: progress >= 100 ? "completed" : "processing",
              }
            : f
        )
      );
      if (progress >= 100) {
        clearInterval(interval);
        toast({
          title: "Processing Complete",
          description: `${file.name} has been processed successfully.`,
        });
      }
    }, 300);
  };

  const handleFiles = useCallback((fileList: FileList | null) => {
    if (!fileList) return;

    const validFiles: UploadedFile[] = [];
    
    Array.from(fileList).forEach((file) => {
      const isExcel =
        file.name.endsWith(".xlsx") ||
        file.name.endsWith(".xls") ||
        file.name.endsWith(".csv");

      if (isExcel) {
        validFiles.push({
          name: file.name,
          size: file.size,
          status: "pending",
          progress: 0,
        });
      } else {
        toast({
          title: "Invalid file type",
          description: `${file.name} is not a supported Excel file.`,
          variant: "destructive",
        });
      }
    });

    if (validFiles.length > 0) {
      setFiles((prev) => [...prev, ...validFiles]);
    }
  }, [toast]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const processAllFiles = () => {
    files.forEach((file, index) => {
      if (file.status === "pending") {
        setFiles((prev) =>
          prev.map((f, i) =>
            i === index ? { ...f, status: "processing" } : f
          )
        );
        processFile(file, index);
      }
    });
  };

  const downloadResults = () => {
    // Placeholder for download functionality
    toast({
      title: "Download Started",
      description: "Your processed attendance file is being downloaded.",
    });
  };

  const pendingCount = files.filter((f) => f.status === "pending").length;
  const completedCount = files.filter((f) => f.status === "completed").length;

  return (
    <DashboardLayout>
      <div className="p-8 max-w-4xl">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Attendance Automation</h1>
          <p className="text-muted-foreground mt-2">
            Upload attendance Excel files to process and generate automated reports
          </p>
        </header>

        {/* Upload Area */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Upload Files</CardTitle>
            <CardDescription>
              Drag and drop Excel files (.xlsx, .xls, .csv) or click to browse
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-all duration-200 ${
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50 hover:bg-muted/50"
              }`}
            >
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                multiple
                onChange={handleFileInput}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className={`w-12 h-12 mx-auto mb-4 ${
                  isDragging ? "text-primary" : "text-muted-foreground"
                }`} />
                <p className="text-foreground font-medium mb-2">
                  {isDragging ? "Drop files here" : "Drop files here or click to upload"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Supports Excel files up to 10MB
                </p>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* File List */}
        {files.length > 0 && (
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Uploaded Files</CardTitle>
                <CardDescription>
                  {pendingCount} pending, {completedCount} completed
                </CardDescription>
              </div>
              <div className="flex gap-2">
                {pendingCount > 0 && (
                  <Button onClick={processAllFiles}>
                    Process All
                  </Button>
                )}
                {completedCount > 0 && (
                  <Button variant="outline" onClick={downloadResults}>
                    <Download className="w-4 h-4 mr-2" />
                    Download Results
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {files.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center p-4 bg-secondary/50 rounded-lg"
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-4 ${
                    file.status === "completed"
                      ? "bg-success/10 text-success"
                      : file.status === "error"
                      ? "bg-destructive/10 text-destructive"
                      : "bg-primary/10 text-primary"
                  }`}>
                    {file.status === "completed" ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : file.status === "error" ? (
                      <AlertCircle className="w-5 h-5" />
                    ) : (
                      <FileSpreadsheet className="w-5 h-5" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {file.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                    {file.status === "processing" && (
                      <Progress value={file.progress} className="mt-2 h-1" />
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium capitalize ${
                      file.status === "completed"
                        ? "text-success"
                        : file.status === "error"
                        ? "text-destructive"
                        : file.status === "processing"
                        ? "text-primary"
                        : "text-muted-foreground"
                    }`}>
                      {file.status}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFile(index)}
                      className="h-8 w-8"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center">
                  1
                </span>
                <span>Upload your attendance Excel file(s)</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center">
                  2
                </span>
                <span>Click "Process All" to start automation</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center">
                  3
                </span>
                <span>Download the processed results as Excel</span>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Attendance;
