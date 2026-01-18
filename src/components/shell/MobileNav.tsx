import { Link, useLocation } from "react-router-dom";
import { Home, Folder, Plus, Store, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: Home, label: "Home", path: "/dashboard" },
  { icon: Folder, label: "Projects", path: "/dashboard" },
  { icon: Plus, label: "Create", path: "/chat", primary: true },
  { icon: Store, label: "Templates", path: "/marketplace" },
  { icon: User, label: "Account", path: "/account" },
];

export function MobileNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background/95 backdrop-blur-md border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          
          if (item.primary) {
            return (
              <Link
                key={item.label}
                to={item.path}
                className="flex items-center justify-center w-14 h-14 -mt-6 rounded-full bg-gradient-to-r from-primary to-secondary shadow-lg"
              >
                <item.icon className="w-6 h-6 text-primary-foreground" />
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[60px]",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
