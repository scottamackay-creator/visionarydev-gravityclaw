interface PoweredByBadgeProps {
  siteName?: string;
  hideBranding?: boolean;
  year?: number;
}

export function PoweredByBadge({ 
  siteName = "Your Site", 
  hideBranding = false,
  year = new Date().getFullYear()
}: PoweredByBadgeProps) {
  return (
    <div 
      className="fixed bottom-2 right-2 text-[10px] opacity-60 hover:opacity-100 
                 transition-opacity z-[9999] text-right font-sans text-muted-foreground"
    >
      <div>© {year} {siteName}</div>
      {!hideBranding && (
        <a 
          href="https://visionarydev.pro" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-muted-foreground hover:underline"
        >
          Built with VisionaryDev.pro
        </a>
      )}
    </div>
  );
}

// Helper function to generate badge HTML for injection into iframes/published sites
export function generateBadgeHtml(siteName: string = "Your Site", hideBranding: boolean = false): string {
  const year = new Date().getFullYear();
  
  return `
    <div id="vd-badge" style="
      position: fixed;
      bottom: 8px;
      right: 8px;
      font-size: 10px;
      opacity: 0.6;
      z-index: 9999;
      text-align: right;
      font-family: system-ui, -apple-system, sans-serif;
      color: #666;
      transition: opacity 0.2s ease;
    ">
      <div>© ${year} ${siteName}</div>
      ${!hideBranding ? `
        <a href="https://visionarydev.pro" target="_blank" rel="noopener noreferrer" style="
          color: #666;
          text-decoration: none;
        ">Built with VisionaryDev.pro</a>
      ` : ''}
    </div>
    <style>
      #vd-badge:hover { opacity: 1 !important; }
      #vd-badge a:hover { text-decoration: underline; }
    </style>
  `;
}
