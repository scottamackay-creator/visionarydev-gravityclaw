import { motion, AnimatePresence } from "framer-motion";

interface TypingUser {
  id: string;
  displayName: string;
  color: string;
}

interface TypingIndicatorProps {
  users: TypingUser[];
}

export function TypingIndicator({ users }: TypingIndicatorProps) {
  if (users.length === 0) return null;

  const displayText = () => {
    if (users.length === 1) {
      return `${users[0].displayName} is typing`;
    }
    if (users.length === 2) {
      return `${users[0].displayName} and ${users[1].displayName} are typing`;
    }
    return `${users[0].displayName} and ${users.length - 1} others are typing`;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10, height: 0 }}
        animate={{ opacity: 1, y: 0, height: 'auto' }}
        exit={{ opacity: 0, y: 10, height: 0 }}
        className="flex items-center gap-2 px-4 py-2 text-xs text-muted-foreground"
      >
        <div className="flex -space-x-1">
          {users.slice(0, 3).map((user) => (
            <div
              key={user.id}
              className="w-5 h-5 rounded-full border-2 border-background flex items-center justify-center text-[8px] font-medium text-white"
              style={{ backgroundColor: user.color }}
            >
              {user.displayName.charAt(0).toUpperCase()}
            </div>
          ))}
        </div>

        <span>{displayText()}</span>

        <div className="flex gap-0.5">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-muted-foreground"
              animate={{
                y: [0, -4, 0],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay: i * 0.15,
              }}
            />
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
