import { useState, useCallback, useRef, useEffect } from 'react';

export type CodeLanguage = 'html' | 'css' | 'js' | 'tsx' | 'json' | null;

export interface StreamingCodeState {
  isActive: boolean;
  currentLanguage: CodeLanguage;
  htmlCode: string;
  cssCode: string;
  jsCode: string;
  totalLines: number;
  newLines: string[]; // Last 3 lines added (for glow effect)
  progress: number; // Estimated 0-100
  currentFile?: string;
}

const initialState: StreamingCodeState = {
  isActive: false,
  currentLanguage: null,
  htmlCode: '',
  cssCode: '',
  jsCode: '',
  totalLines: 0,
  newLines: [],
  progress: 0,
};

export function useStreamingCodePreview() {
  const [state, setState] = useState<StreamingCodeState>(initialState);
  const accumulatedTextRef = useRef('');
  const lastProcessedLengthRef = useRef(0);

  const detectLanguage = useCallback((codeBlock: string): CodeLanguage => {
    const langMatch = codeBlock.match(/^```(\w+)/);
    if (!langMatch) return null;
    
    const lang = langMatch[1].toLowerCase();
    if (lang === 'html' || lang === 'htm') return 'html';
    if (lang === 'css' || lang === 'scss' || lang === 'sass') return 'css';
    if (lang === 'js' || lang === 'javascript' || lang === 'typescript' || lang === 'ts' || lang === 'tsx' || lang === 'jsx') return 'js';
    if (lang === 'json') return 'json';
    return 'js'; // Default to JS for unknown
  }, []);

  const extractCodeBlocks = useCallback((text: string) => {
    const blocks: { language: CodeLanguage; code: string; isComplete: boolean }[] = [];
    
    // Match complete code blocks
    const completeBlockRegex = /```(\w+)\s*\n([\s\S]*?)```/g;
    let match;
    
    while ((match = completeBlockRegex.exec(text)) !== null) {
      const lang = detectLanguage('```' + match[1]);
      blocks.push({
        language: lang,
        code: match[2],
        isComplete: true,
      });
    }
    
    // Check for incomplete code block at the end
    const incompleteMatch = text.match(/```(\w+)\s*\n([\s\S]*)$/);
    if (incompleteMatch && !text.endsWith('```')) {
      const lastCompleteBlockEnd = text.lastIndexOf('```\n');
      const incompleteStart = text.indexOf('```' + incompleteMatch[1], lastCompleteBlockEnd > 0 ? lastCompleteBlockEnd + 3 : 0);
      
      if (incompleteStart >= 0) {
        const codeContent = text.slice(incompleteStart).match(/```\w+\s*\n([\s\S]*)/);
        if (codeContent) {
          blocks.push({
            language: detectLanguage('```' + incompleteMatch[1]),
            code: codeContent[1],
            isComplete: false,
          });
        }
      }
    }
    
    return blocks;
  }, [detectLanguage]);

  const processStreamingText = useCallback((text: string) => {
    accumulatedTextRef.current = text;
    
    const blocks = extractCodeBlocks(text);
    
    if (blocks.length === 0) {
      setState(prev => ({ ...prev, isActive: false }));
      return;
    }
    
    let htmlCode = '';
    let cssCode = '';
    let jsCode = '';
    let currentLanguage: CodeLanguage = null;
    let totalLines = 0;
    
    blocks.forEach(block => {
      const lines = block.code.split('\n');
      totalLines += lines.length;
      
      if (block.language === 'html') {
        htmlCode = block.code;
      } else if (block.language === 'css') {
        cssCode = block.code;
      } else if (block.language === 'js' || block.language === 'tsx' || block.language === 'json') {
        jsCode = block.code;
      }
      
      // Current language is the last incomplete block, or last complete one
      if (!block.isComplete) {
        currentLanguage = block.language;
      }
    });
    
    // If no incomplete block, use the last complete one
    if (!currentLanguage && blocks.length > 0) {
      currentLanguage = blocks[blocks.length - 1].language;
    }
    
    // Get new lines for glow effect
    const currentCode = currentLanguage === 'html' ? htmlCode : currentLanguage === 'css' ? cssCode : jsCode;
    const newLines = currentCode.split('\n').slice(-3);
    
    // Estimate progress based on common response patterns
    const hasClosingBlock = text.includes('```\n\n') || text.endsWith('```');
    const progress = hasClosingBlock ? 100 : Math.min(90, Math.floor((totalLines / 50) * 100));
    
    setState({
      isActive: true,
      currentLanguage,
      htmlCode,
      cssCode,
      jsCode,
      totalLines,
      newLines,
      progress,
    });
  }, [extractCodeBlocks]);

  const startStreaming = useCallback((fileName?: string) => {
    accumulatedTextRef.current = '';
    lastProcessedLengthRef.current = 0;
    setState({
      ...initialState,
      isActive: true,
      currentFile: fileName,
    });
  }, []);

  const updateWithChunk = useCallback((chunk: string) => {
    const newText = accumulatedTextRef.current + chunk;
    processStreamingText(newText);
  }, [processStreamingText]);

  const complete = useCallback(() => {
    setState(prev => ({
      ...prev,
      isActive: false,
      progress: 100,
    }));
    accumulatedTextRef.current = '';
  }, []);

  const reset = useCallback(() => {
    setState(initialState);
    accumulatedTextRef.current = '';
    lastProcessedLengthRef.current = 0;
  }, []);

  return {
    ...state,
    startStreaming,
    updateWithChunk,
    processStreamingText,
    complete,
    reset,
  };
}
