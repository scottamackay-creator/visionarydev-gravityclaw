import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { toast } from 'sonner';

interface VoiceCommand {
  patterns: RegExp[];
  action: (match: RegExpMatchArray) => void;
  description: string;
}

export function useVoiceCommands() {
  const navigate = useNavigate();
  const { setTheme } = useTheme();
  
  const commands: VoiceCommand[] = [
    {
      patterns: [
        /go to (?:the )?dashboard/i,
        /show (?:my )?dashboard/i,
        /open dashboard/i,
      ],
      action: () => {
        navigate('/dashboard');
        toast.success('Navigating to dashboard');
      },
      description: 'Navigate to dashboard',
    },
    {
      patterns: [
        /go to (?:the )?home/i,
        /go home/i,
        /show home/i,
      ],
      action: () => {
        navigate('/');
        toast.success('Navigating to home');
      },
      description: 'Navigate to home',
    },
    {
      patterns: [
        /go to (?:the )?marketplace/i,
        /show (?:the )?marketplace/i,
        /open marketplace/i,
        /browse templates/i,
      ],
      action: () => {
        navigate('/marketplace');
        toast.success('Opening marketplace');
      },
      description: 'Open template marketplace',
    },
    {
      patterns: [
        /go to (?:the )?plugins/i,
        /show plugins/i,
        /open plugins/i,
      ],
      action: () => {
        navigate('/plugins');
        toast.success('Opening plugins');
      },
      description: 'Open plugin marketplace',
    },
    {
      patterns: [
        /change theme to dark/i,
        /switch to dark (?:mode|theme)/i,
        /enable dark mode/i,
        /dark mode/i,
      ],
      action: () => {
        setTheme('dark');
        toast.success('Switched to dark mode');
      },
      description: 'Switch to dark theme',
    },
    {
      patterns: [
        /change theme to light/i,
        /switch to light (?:mode|theme)/i,
        /enable light mode/i,
        /light mode/i,
      ],
      action: () => {
        setTheme('light');
        toast.success('Switched to light mode');
      },
      description: 'Switch to light theme',
    },
    {
      patterns: [
        /go to (?:my )?account/i,
        /show (?:my )?account/i,
        /open (?:my )?account/i,
        /account settings/i,
      ],
      action: () => {
        navigate('/account');
        toast.success('Opening account');
      },
      description: 'Open account settings',
    },
    {
      patterns: [
        /go to pricing/i,
        /show pricing/i,
        /view plans/i,
      ],
      action: () => {
        navigate('/pricing');
        toast.success('Opening pricing');
      },
      description: 'View pricing plans',
    },
    {
      patterns: [
        /sign out/i,
        /log out/i,
        /logout/i,
      ],
      action: () => {
        toast.info('To sign out, please use the account menu');
      },
      description: 'Sign out (requires confirmation)',
    },
    {
      patterns: [
        /new project/i,
        /create (?:a )?(?:new )?project/i,
        /start (?:a )?(?:new )?project/i,
      ],
      action: () => {
        navigate('/dashboard');
        toast.success('Ready to create a new project');
      },
      description: 'Create new project',
    },
  ];
  
  const processCommand = useCallback((transcript: string): boolean => {
    const normalizedTranscript = transcript.toLowerCase().trim();
    
    for (const command of commands) {
      for (const pattern of command.patterns) {
        const match = normalizedTranscript.match(pattern);
        if (match) {
          command.action(match);
          return true;
        }
      }
    }
    
    return false;
  }, [commands]);
  
  const getAvailableCommands = useCallback(() => {
    return commands.map(c => c.description);
  }, [commands]);
  
  return {
    processCommand,
    getAvailableCommands,
  };
}
