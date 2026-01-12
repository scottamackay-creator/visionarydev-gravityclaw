/**
 * Code Guardian - Security scanning for AI-generated code
 * Phase 1: Autonomous Defense Grid
 */

export interface SecurityScanResult {
  isClean: boolean;
  threats: SecurityThreat[];
  score: number; // 0-100, higher is safer
}

export interface SecurityThreat {
  type: 'xss' | 'sql_injection' | 'rls_bypass' | 'auth_bypass' | 'malicious_script' | 'data_exfil';
  severity: 'low' | 'medium' | 'high' | 'critical';
  line?: number;
  description: string;
  pattern: string;
}

// Dangerous patterns to detect
const THREAT_PATTERNS: Array<{
  type: SecurityThreat['type'];
  severity: SecurityThreat['severity'];
  patterns: RegExp[];
  description: string;
}> = [
  {
    type: 'xss',
    severity: 'high',
    patterns: [
      /dangerouslySetInnerHTML\s*=\s*\{\s*\{\s*__html:\s*[^}]*\}\s*\}/gi,
      /innerHTML\s*=\s*[^;]+/gi,
      /document\.write\s*\(/gi,
      /eval\s*\(/gi,
      /new\s+Function\s*\(/gi,
    ],
    description: 'Potential XSS vulnerability detected',
  },
  {
    type: 'sql_injection',
    severity: 'critical',
    patterns: [
      /\$\{[^}]+\}.*(?:SELECT|INSERT|UPDATE|DELETE|DROP|ALTER)/gi,
      /`[^`]*(?:SELECT|INSERT|UPDATE|DELETE|DROP|ALTER)[^`]*\$\{/gi,
      /\.rpc\s*\(\s*['"]execute_sql['"]/gi,
      /\.rpc\s*\(\s*['"]raw_query['"]/gi,
    ],
    description: 'Potential SQL injection vulnerability',
  },
  {
    type: 'rls_bypass',
    severity: 'critical',
    patterns: [
      /SECURITY\s+DEFINER/gi,
      /ALTER\s+TABLE.*DISABLE\s+ROW\s+LEVEL\s+SECURITY/gi,
      /DROP\s+POLICY/gi,
      /supabase_service_role_key/gi,
      /service_role/gi,
    ],
    description: 'Potential RLS bypass attempt',
  },
  {
    type: 'auth_bypass',
    severity: 'critical',
    patterns: [
      /auth\.uid\(\)\s*=\s*['"][^'"]+['"]/gi,
      /\.auth\.admin/gi,
      /admin_token/gi,
      /bypass_auth/gi,
    ],
    description: 'Potential authentication bypass',
  },
  {
    type: 'malicious_script',
    severity: 'high',
    patterns: [
      /fetch\s*\(\s*['"](?:https?:)?\/\/(?!didqlskmpdqtjhlghwir\.supabase\.co)[^'"]+['"]/gi,
      /XMLHttpRequest/gi,
      /\.createElement\s*\(\s*['"]script['"]\s*\)/gi,
      /window\.location\s*=\s*/gi,
      /document\.location\s*=\s*/gi,
    ],
    description: 'Potential malicious script injection',
  },
  {
    type: 'data_exfil',
    severity: 'critical',
    patterns: [
      /localStorage\.getItem.*fetch/gi,
      /sessionStorage\.getItem.*fetch/gi,
      /document\.cookie.*fetch/gi,
      /navigator\.sendBeacon/gi,
    ],
    description: 'Potential data exfiltration attempt',
  },
];

// Safe patterns to whitelist
const SAFE_PATTERNS = [
  /\/\/.*$/gm, // Comments
  /\/\*[\s\S]*?\*\//gm, // Block comments
  /'[^']*'/g, // String literals (for error messages)
  /"[^"]*"/g, // String literals
];

/**
 * Scan code for security threats
 */
export function scanCode(code: string): SecurityScanResult {
  const threats: SecurityThreat[] = [];
  let score = 100;

  // Clean the code of safe patterns for analysis
  let cleanedCode = code;
  for (const safePattern of SAFE_PATTERNS) {
    cleanedCode = cleanedCode.replace(safePattern, '');
  }

  // Check each threat pattern
  for (const threatDef of THREAT_PATTERNS) {
    for (const pattern of threatDef.patterns) {
      const matches = cleanedCode.match(pattern);
      if (matches) {
        for (const match of matches) {
          // Find the line number
          const beforeMatch = code.substring(0, code.indexOf(match));
          const lineNumber = (beforeMatch.match(/\n/g) || []).length + 1;

          threats.push({
            type: threatDef.type,
            severity: threatDef.severity,
            line: lineNumber,
            description: threatDef.description,
            pattern: match.substring(0, 50) + (match.length > 50 ? '...' : ''),
          });

          // Reduce score based on severity
          switch (threatDef.severity) {
            case 'critical':
              score -= 30;
              break;
            case 'high':
              score -= 20;
              break;
            case 'medium':
              score -= 10;
              break;
            case 'low':
              score -= 5;
              break;
          }
        }
      }
    }
  }

  return {
    isClean: threats.length === 0,
    threats,
    score: Math.max(0, score),
  };
}

/**
 * Validate code before deployment
 */
export function validateForDeployment(code: string): {
  allowed: boolean;
  result: SecurityScanResult;
  message: string;
} {
  const result = scanCode(code);

  // Block if critical threats found
  const criticalThreats = result.threats.filter((t) => t.severity === 'critical');
  if (criticalThreats.length > 0) {
    return {
      allowed: false,
      result,
      message: `⛔ BLOCKED: ${criticalThreats.length} critical security threat(s) detected. Deployment prevented.`,
    };
  }

  // Warn but allow if high threats found
  const highThreats = result.threats.filter((t) => t.severity === 'high');
  if (highThreats.length > 0) {
    return {
      allowed: true,
      result,
      message: `⚠️ WARNING: ${highThreats.length} high-severity issue(s) detected. Review before deployment.`,
    };
  }

  // Allow with minor issues
  if (result.threats.length > 0) {
    return {
      allowed: true,
      result,
      message: `ℹ️ ${result.threats.length} minor issue(s) detected. Code approved for deployment.`,
    };
  }

  return {
    allowed: true,
    result,
    message: '✅ Code is clean. No security threats detected.',
  };
}

/**
 * Get a formatted report of security issues
 */
export function generateSecurityReport(result: SecurityScanResult): string {
  if (result.isClean) {
    return '🛡️ Security Scan Complete\n\n✅ No threats detected. Security score: 100/100';
  }

  let report = `🛡️ Security Scan Complete\n\nSecurity Score: ${result.score}/100\n\n`;
  report += `Found ${result.threats.length} potential issue(s):\n\n`;

  const groupedThreats = result.threats.reduce(
    (acc, threat) => {
      if (!acc[threat.severity]) acc[threat.severity] = [];
      acc[threat.severity].push(threat);
      return acc;
    },
    {} as Record<string, SecurityThreat[]>
  );

  const severityOrder = ['critical', 'high', 'medium', 'low'];
  const severityEmoji = {
    critical: '🔴',
    high: '🟠',
    medium: '🟡',
    low: '🟢',
  };

  for (const severity of severityOrder) {
    const threats = groupedThreats[severity];
    if (threats?.length) {
      report += `\n${severityEmoji[severity as keyof typeof severityEmoji]} ${severity.toUpperCase()} (${threats.length}):\n`;
      for (const threat of threats) {
        report += `  • Line ${threat.line}: ${threat.description}\n`;
        report += `    Pattern: \`${threat.pattern}\`\n`;
      }
    }
  }

  return report;
}
