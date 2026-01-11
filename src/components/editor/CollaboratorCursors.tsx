import { motion, AnimatePresence } from "framer-motion";

interface Collaborator {
  id: string;
  displayName: string;
  color: string;
  cursor?: { x: number; y: number };
}

interface CollaboratorCursorsProps {
  collaborators: Collaborator[];
  containerRef: React.RefObject<HTMLElement>;
}

export function CollaboratorCursors({ collaborators, containerRef }: CollaboratorCursorsProps) {
  const cursorsWithPosition = collaborators.filter(c => c.cursor);

  return (
    <AnimatePresence>
      {cursorsWithPosition.map((collaborator) => (
        <motion.div
          key={collaborator.id}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          transition={{ duration: 0.15 }}
          style={{
            position: 'absolute',
            left: collaborator.cursor!.x,
            top: collaborator.cursor!.y,
            pointerEvents: 'none',
            zIndex: 50,
          }}
        >
          {/* Cursor pointer */}
          <svg
            width="16"
            height="20"
            viewBox="0 0 16 20"
            fill="none"
            style={{ transform: 'translate(-2px, -2px)' }}
          >
            <path
              d="M0 0L16 12L8 12L4 20L0 0Z"
              fill={collaborator.color}
              stroke="white"
              strokeWidth="1"
            />
          </svg>
          
          {/* Name label */}
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute left-4 top-4 px-1.5 py-0.5 rounded text-[10px] font-medium text-white whitespace-nowrap shadow-md"
            style={{ backgroundColor: collaborator.color }}
          >
            {collaborator.displayName}
          </motion.div>
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
