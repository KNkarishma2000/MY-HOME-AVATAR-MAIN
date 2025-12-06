import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface AuthContextType {
  isAuthenticated: boolean;
  user: { username: string } | null;
  login: (username: string, password: string) => { success: boolean; error?: string };
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Demo credentials - NOT for production use
const DEMO_CREDENTIALS = {
  username: "homeavatar",
  password: "Admin@2025",
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ username: string } | null>(null);

  useEffect(() => {
    // Check for existing session on mount
    const storedAuth = localStorage.getItem("auth_session");
    if (storedAuth) {
      try {
        const session = JSON.parse(storedAuth);
        if (session.isAuthenticated && session.username) {
          setIsAuthenticated(true);
          setUser({ username: session.username });
        }
      } catch {
        localStorage.removeItem("auth_session");
      }
    }
  }, []);

  const login = (username: string, password: string) => {
    if (username === DEMO_CREDENTIALS.username && password === DEMO_CREDENTIALS.password) {
      setIsAuthenticated(true);
      setUser({ username });
      localStorage.setItem("auth_session", JSON.stringify({ isAuthenticated: true, username }));
      return { success: true };
    }
    return { success: false, error: "Invalid username or password" };
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem("auth_session");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
