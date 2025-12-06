import { Link } from "react-router-dom";
import { Search, FileSpreadsheet, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/DashboardLayout";

const features = [
  {
    title: "Google Drive Search",
    description: "Search for files and folders in your Google Drive and quickly access them.",
    icon: Search,
    link: "/drive-search",
    color: "bg-primary/10 text-primary",
  },
  {
    title: "Attendance Automation",
    description: "Upload attendance Excel sheets and get automated processed results.",
    icon: FileSpreadsheet,
    link: "/attendance",
    color: "bg-success/10 text-success",
  },
];

const Dashboard = () => {
  return (
    <DashboardLayout>
      <div className="p-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Welcome Back</h1>
          <p className="text-muted-foreground mt-2">
            Choose a tool to get started with your workflow
          </p>
        </header>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl">
          {features.map((feature) => (
            <Card 
              key={feature.title} 
              className="group hover:shadow-lg transition-all duration-300 border-border hover:border-primary/30"
            >
              <CardHeader>
                <div className={`w-12 h-12 rounded-lg ${feature.color} flex items-center justify-center mb-4`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
                <CardDescription className="text-muted-foreground">
                  {feature.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link to={feature.link}>
                  <Button className="group-hover:translate-x-1 transition-transform">
                    Get Started
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <section className="mt-12 max-w-4xl">
          <h2 className="text-xl font-semibold text-foreground mb-4">Quick Stats</h2>
          <div className="grid grid-cols-3 gap-4">
            <Card className="p-4">
              <p className="text-2xl font-bold text-foreground">0</p>
              <p className="text-sm text-muted-foreground">Recent Searches</p>
            </Card>
            <Card className="p-4">
              <p className="text-2xl font-bold text-foreground">0</p>
              <p className="text-sm text-muted-foreground">Files Processed</p>
            </Card>
            <Card className="p-4">
              <p className="text-2xl font-bold text-foreground">Ready</p>
              <p className="text-sm text-muted-foreground">System Status</p>
            </Card>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
