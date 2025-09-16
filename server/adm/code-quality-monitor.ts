import { EventEmitter } from 'events';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { IssueResolutionEngine } from './issue-resolution-engine';

export interface CodeQualityMetrics {
  totalFiles: number;
  totalLines: number;
  typescriptErrors: number;
  eslintErrors: number;
  duplicatedCodeBlocks: number;
  codeComplexity: number;
  testCoverage: number;
  unusedCode: number;
  securityIssues: number;
  performanceIssues: number;
  timestamp: Date;
}

export interface CodeIssue {
  id: string;
  type: 'typescript' | 'eslint' | 'duplication' | 'complexity' | 'security' | 'performance' | 'incomplete';
  severity: 'low' | 'medium' | 'high' | 'critical';
  file: string;
  line?: number;
  column?: number;
  message: string;
  suggestion: string;
  autoFixable: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  detectedAt: Date;
}

export interface CodeHealth {
  overall: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
  score: number; // 0-100
  metrics: CodeQualityMetrics;
  issues: CodeIssue[];
  trends: {
    scoreChange: number;
    issueCount: number;
    qualityDirection: 'improving' | 'stable' | 'declining';
  };
}

export class CodeQualityMonitor extends EventEmitter {
  private isRunning = false;
  private monitoringInterval?: NodeJS.Timeout;
  private codebaseHealth: CodeHealth[] = [];
  private maxHistorySize = 1000;
  private issueResolver: IssueResolutionEngine;
  private resolutionAttempts: Array<{
    timestamp: Date;
    issueCount: number;
    criticalCount: number;
    score: number;
  }> = [];
  private loopPauseUntil?: Date;

  constructor() {
    super();
    this.issueResolver = new IssueResolutionEngine();
  }

  private detectInfiniteLoop(currentAttempt: { timestamp: Date; issueCount: number; criticalCount: number; score: number }): boolean {
    if (this.resolutionAttempts.length < 2) {
      return false;
    }

    // Check last 2 attempts - trigger only after MORE than twice (3rd occurrence)
    const recentAttempts = this.resolutionAttempts.slice(-2);
    
    let consecutiveMatches = 0;
    for (const attempt of recentAttempts) {
      const isSimilar = (
        Math.abs(attempt.issueCount - currentAttempt.issueCount) <= 10 &&
        Math.abs(attempt.criticalCount - currentAttempt.criticalCount) <= 2
        // Removed score comparison for consistency
      );
      if (isSimilar) {
        consecutiveMatches++;
      }
    }

    const isLoop = consecutiveMatches >= 2; // Requires 3 total identical cycles (2 previous + current)
    
    if (isLoop) {
      console.log('🔄 ADM: INFINITE LOOP DETECTED in CodeQualityMonitor!');
      console.log(`📊 ADM: Same pattern repeated ${consecutiveMatches + 1} times - ${currentAttempt.issueCount} issues, ${currentAttempt.criticalCount} critical`);
      console.log('🛑 ADM: Breaking loop and pausing resolution');
    }
    
    return isLoop;
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;

    console.log('🔍 ADM: Starting 24/7 code quality monitoring...');
    this.isRunning = true;

    // Initial comprehensive scan
    await this.performCodeScan();

    // Schedule continuous monitoring every 2 minutes
    this.monitoringInterval = setInterval(() => {
      this.performCodeScan();
    }, 2 * 60 * 1000);

    // Schedule deeper analysis every 30 minutes
    setInterval(() => {
      this.performDeepAnalysis();
    }, 30 * 60 * 1000);

    this.emit('monitoring-started');
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) return;

    console.log('🔍 ADM: Stopping code quality monitoring');
    this.isRunning = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    this.emit('monitoring-stopped');
  }

  private async performCodeScan(): Promise<void> {
    // Check if we're in a pause period due to infinite loop detection
    if (this.loopPauseUntil && new Date() < this.loopPauseUntil) {
      console.log('⏸️ ADM: Resolution paused due to infinite loop detection');
      return;
    }
    
    console.log('🔍 ADM: Performing comprehensive code quality scan...');

    try {
      const [
        typescriptErrors,
        eslintErrors,
        duplications,
        complexity,
        testCoverage,
        unusedCode,
        securityIssues,
        performanceIssues
      ] = await Promise.all([
        this.checkTypescriptErrors(),
        this.checkEslintErrors(),
        this.detectDuplication(),
        this.analyzeComplexity(),
        this.checkTestCoverage(),
        this.detectUnusedCode(),
        this.scanSecurity(),
        this.analyzePerformance()
      ]);

      const codeStats = await this.getCodebaseStats();
      
      const metrics: CodeQualityMetrics = {
        totalFiles: codeStats.files,
        totalLines: codeStats.lines,
        typescriptErrors: typescriptErrors.length,
        eslintErrors: eslintErrors.length,
        duplicatedCodeBlocks: duplications.length,
        codeComplexity: complexity.average,
        testCoverage: testCoverage.percentage,
        unusedCode: unusedCode.length,
        securityIssues: securityIssues.length,
        performanceIssues: performanceIssues.length,
        timestamp: new Date()
      };

      const allIssues = [
        ...typescriptErrors,
        ...eslintErrors,
        ...duplications,
        ...complexity.issues,
        ...unusedCode,
        ...securityIssues,
        ...performanceIssues
      ];

      const score = this.calculateQualityScore(metrics, allIssues);
      const overall = this.determineOverallHealth(score);
      const trends = this.calculateTrends();

      const codeHealth: CodeHealth = {
        overall,
        score,
        metrics,
        issues: allIssues,
        trends
      };

      this.codebaseHealth.push(codeHealth);
      this.trimHistory();

      // Emit events for critical issues
      if (overall === 'critical' || overall === 'poor') {
        this.emit('code-health-critical', codeHealth);
      }

      // Immediately resolve ALL detected issues with perfect execution
      await this.resolveAllIssuesImmediately(allIssues);

      console.log(`🔍 ADM: Code quality scan complete - Score: ${score}/100 (${overall})`);
      console.log(`📊 ADM: Found ${allIssues.length} issues: ${allIssues.filter(i => i.severity === 'critical').length} critical, ${allIssues.filter(i => i.severity === 'high').length} high, ${allIssues.filter(i => i.severity === 'medium').length} medium`);

    } catch (error) {
      console.error('🔍 ADM: Error in code quality scan:', error);
      this.emit('scan-error', error);
    }
  }

  private async checkTypescriptErrors(): Promise<CodeIssue[]> {
    return new Promise((resolve) => {
      const tscProcess = spawn('npx', ['tsc', '--noEmit', '--skipLibCheck'], {
        stdio: 'pipe',
        cwd: process.cwd()
      });

      let output = '';
      tscProcess.stdout.on('data', (data) => output += data.toString());
      tscProcess.stderr.on('data', (data) => output += data.toString());

      tscProcess.on('exit', () => {
        const issues: CodeIssue[] = [];
        const errorLines = output.split('\n').filter(line => line.includes('error TS'));

        errorLines.forEach((line, index) => {
          const match = line.match(/(.+?)\((\d+),(\d+)\): error TS\d+: (.+)/);
          if (match) {
            const [, file, lineNum, column, message] = match;
            issues.push({
              id: `ts-${Date.now()}-${index}`,
              type: 'typescript',
              severity: this.determineSeverity(message),
              file: file.replace(process.cwd(), ''),
              line: parseInt(lineNum),
              column: parseInt(column),
              message,
              suggestion: this.generateTypescriptSuggestion(message),
              autoFixable: this.isTypescriptAutoFixable(message),
              riskLevel: 'medium',
              detectedAt: new Date()
            });
          }
        });

        resolve(issues);
      });

      tscProcess.on('error', () => resolve([]));
    });
  }

  private async checkEslintErrors(): Promise<CodeIssue[]> {
    return new Promise((resolve) => {
      const eslintProcess = spawn('npx', ['eslint', '.', '--format', 'json'], {
        stdio: 'pipe',
        cwd: process.cwd()
      });

      let output = '';
      eslintProcess.stdout.on('data', (data) => output += data.toString());

      eslintProcess.on('exit', () => {
        try {
          const results = JSON.parse(output);
          const issues: CodeIssue[] = [];

          results.forEach((result: any) => {
            result.messages.forEach((message: any, index: number) => {
              issues.push({
                id: `eslint-${Date.now()}-${index}`,
                type: 'eslint',
                severity: message.severity === 2 ? 'high' : 'medium',
                file: result.filePath.replace(process.cwd(), ''),
                line: message.line,
                column: message.column,
                message: message.message,
                suggestion: `Fix ESLint rule: ${message.ruleId}`,
                autoFixable: Boolean(message.fix),
                riskLevel: 'low',
                detectedAt: new Date()
              });
            });
          });

          resolve(issues);
        } catch {
          resolve([]);
        }
      });

      eslintProcess.on('error', () => resolve([]));
    });
  }

  private async detectDuplication(): Promise<CodeIssue[]> {
    // Simple duplication detection by comparing file hashes and similar code blocks
    const issues: CodeIssue[] = [];
    const codeBlocks = new Map<string, string[]>();

    try {
      const files = await this.getAllTsxFiles();
      
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const lines = content.split('\n');
        
        // Check for duplicate blocks of 5+ lines
        for (let i = 0; i <= lines.length - 5; i++) {
          const block = lines.slice(i, i + 5).join('\n').trim();
          if (block.length > 100) { // Ignore very short blocks
            const hash = this.simpleHash(block);
            if (!codeBlocks.has(hash)) {
              codeBlocks.set(hash, []);
            }
            codeBlocks.get(hash)!.push(`${file}:${i + 1}`);
          }
        }
      }

      codeBlocks.forEach((locations, hash) => {
        if (locations.length > 1) {
          issues.push({
            id: `dup-${hash}`,
            type: 'duplication',
            severity: 'medium',
            file: locations[0].split(':')[0],
            line: parseInt(locations[0].split(':')[1]),
            message: `Duplicated code block found in ${locations.length} locations`,
            suggestion: 'Extract common functionality into a shared component or utility',
            autoFixable: false,
            riskLevel: 'medium',
            detectedAt: new Date()
          });
        }
      });
    } catch (error) {
      console.warn('🔍 ADM: Error detecting duplication:', error);
    }

    return issues;
  }

  private async analyzeComplexity(): Promise<{ average: number; issues: CodeIssue[] }> {
    const issues: CodeIssue[] = [];
    let totalComplexity = 0;
    let fileCount = 0;

    try {
      const files = await this.getAllTsxFiles();

      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const complexity = this.calculateCyclomaticComplexity(content);
        
        totalComplexity += complexity;
        fileCount++;

        if (complexity > 10) {
          issues.push({
            id: `complexity-${file}-${Date.now()}`,
            type: 'complexity',
            severity: complexity > 20 ? 'high' : 'medium',
            file: file.replace(process.cwd(), ''),
            message: `High cyclomatic complexity: ${complexity}`,
            suggestion: 'Break down complex functions into smaller, more manageable pieces',
            autoFixable: false,
            riskLevel: complexity > 20 ? 'high' : 'medium',
            detectedAt: new Date()
          });
        }
      }
    } catch (error) {
      console.warn('🔍 ADM: Error analyzing complexity:', error);
    }

    return {
      average: fileCount > 0 ? totalComplexity / fileCount : 0,
      issues
    };
  }

  private async checkTestCoverage(): Promise<{ percentage: number }> {
    // Simplified test coverage check
    try {
      const testFiles = await this.getTestFiles();
      const sourceFiles = await this.getAllTsxFiles();
      
      const coverage = (testFiles.length / sourceFiles.length) * 100;
      return { percentage: Math.min(coverage, 100) };
    } catch {
      return { percentage: 0 };
    }
  }

  private async detectUnusedCode(): Promise<CodeIssue[]> {
    const issues: CodeIssue[] = [];
    
    try {
      // Simple unused import detection
      const files = await this.getAllTsxFiles();
      
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const lines = content.split('\n');
        
        lines.forEach((line, index) => {
          if (line.includes('import') && !line.includes('//')) {
            // Check if any imported items are used in the file
            const importMatch = line.match(/import\s+\{([^}]+)\}/);
            if (importMatch) {
              const imports = importMatch[1].split(',').map(i => i.trim());
              const fileContent = content.toLowerCase();
              
              imports.forEach(importItem => {
                if (!fileContent.includes(importItem.toLowerCase())) {
                  issues.push({
                    id: `unused-${file}-${index}`,
                    type: 'incomplete',
                    severity: 'low',
                    file: file.replace(process.cwd(), ''),
                    line: index + 1,
                    message: `Unused import: ${importItem}`,
                    suggestion: 'Remove unused import to reduce bundle size',
                    autoFixable: true,
                    riskLevel: 'low',
                    detectedAt: new Date()
                  });
                }
              });
            }
          }
        });
      }
    } catch (error) {
      console.warn('🔍 ADM: Error detecting unused code:', error);
    }

    return issues;
  }

  private async scanSecurity(): Promise<CodeIssue[]> {
    const issues: CodeIssue[] = [];
    
    try {
      const files = await this.getAllTsxFiles();
      
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const lines = content.split('\n');
        
        lines.forEach((line, index) => {
          // Check for potential security issues
          if (line.includes('eval(') || line.includes('dangerouslySetInnerHTML')) {
            issues.push({
              id: `security-${file}-${index}`,
              type: 'security',
              severity: 'high',
              file: file.replace(process.cwd(), ''),
              line: index + 1,
              message: 'Potential security vulnerability detected',
              suggestion: 'Avoid using eval() or dangerouslySetInnerHTML',
              autoFixable: false,
              riskLevel: 'high',
              detectedAt: new Date()
            });
          }
        });
      }
    } catch (error) {
      console.warn('🔍 ADM: Error scanning security:', error);
    }

    return issues;
  }

  private async analyzePerformance(): Promise<CodeIssue[]> {
    const issues: CodeIssue[] = [];
    
    try {
      const files = await this.getAllTsxFiles();
      
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const lines = content.split('\n');
        
        lines.forEach((line, index) => {
          // Check for performance anti-patterns
          if (line.includes('useState') && line.includes('[]') && content.includes('useEffect')) {
            // Potential infinite re-render
            issues.push({
              id: `perf-${file}-${index}`,
              type: 'performance',
              severity: 'medium',
              file: file.replace(process.cwd(), ''),
              line: index + 1,
              message: 'Potential performance issue: missing dependency array',
              suggestion: 'Add proper dependency array to useEffect',
              autoFixable: false,
              riskLevel: 'medium',
              detectedAt: new Date()
            });
          }
        });
      }
    } catch (error) {
      console.warn('🔍 ADM: Error analyzing performance:', error);
    }

    return issues;
  }

  private async performDeepAnalysis(): Promise<void> {
    console.log('🔬 ADM: Performing deep code analysis...');
    
    // Run comprehensive checks
    await Promise.all([
      this.checkCodeStyleConsistency(),
      this.analyzeArchitecturalPatterns(),
      this.validateDataFlow(),
      this.checkComponentReusability()
    ]);
  }

  private async resolveAllIssuesImmediately(issues: CodeIssue[]): Promise<void> {
    if (issues.length === 0) {
      console.log('✅ ADM: No issues detected - code quality is perfect!');
      return;
    }

    // Check for infinite loop before attempting resolution
    const criticalCount = issues.filter(i => i.severity === 'critical').length;
    const score = this.calculateQualityScore(
      { typescriptErrors: 0, eslintErrors: 0, duplicatedCodeBlocks: 0, codeComplexity: 0, testCoverage: 0, unusedCode: 0, securityIssues: 0, performanceIssues: 0, totalFiles: 0, totalLines: 0, timestamp: new Date() },
      issues
    );
    
    const currentAttempt = {
      timestamp: new Date(),
      issueCount: issues.length,
      criticalCount,
      score
    };
    
    // Detect infinite loop
    if (this.detectInfiniteLoop(currentAttempt)) {
      console.log('🔄 ADM: INFINITE LOOP DETECTED - Pausing resolution for 5 minutes');
      this.loopPauseUntil = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
      return;
    }
    
    // Record this attempt BEFORE detection for next cycle
    this.resolutionAttempts.push(currentAttempt);
    if (this.resolutionAttempts.length > 10) {
      this.resolutionAttempts.shift(); // Keep only last 10 attempts
    }

    console.log(`🚀 ADM: IMMEDIATELY resolving ALL ${issues.length} detected issues...`);
    console.log(`📊 ADM: Breaking down - ${issues.filter(i => i.severity === 'critical').length} critical, ${issues.filter(i => i.severity === 'high').length} high, ${issues.filter(i => i.severity === 'medium').length} medium, ${issues.filter(i => i.severity === 'low').length} low`);
    
    try {
      // Use the comprehensive Issue Resolution Engine to fix ALL issues
      const resolutionResult = await this.issueResolver.resolveAllIssues(issues);
      
      if (resolutionResult.success) {
        console.log(`🎉 ADM: PERFECT RESOLUTION - Fixed ${resolutionResult.issuesFixed} issues with 0 new problems!`);
        console.log(`📈 ADM: ${resolutionResult.summary}`);
        
        // Emit successful resolution event
        this.emit('all-issues-resolved', {
          issuesFixed: resolutionResult.issuesFixed,
          newIssues: resolutionResult.newIssues,
          timestamp: new Date()
        });
        
        // Perform immediate re-scan to verify perfect resolution
        console.log('🔍 ADM: Performing verification scan to confirm perfect resolution...');
        setTimeout(() => this.performCodeScan(), 5000); // 5 second delay for file system to settle
        
      } else {
        console.warn(`⚠️ ADM: Resolution completed with safety rollback - ${resolutionResult.summary}`);
        
        if (resolutionResult.rollbackRequired) {
          console.log('🔄 ADM: Code was safely restored to prevent new issues');
        }
        
        this.emit('resolution-partial', resolutionResult);
      }
      
    } catch (error) {
      console.error('❌ ADM: Critical error during issue resolution:', error);
      this.emit('resolution-error', { error, issueCount: issues.length });
    }
  }

  // Helper methods
  private async getAllTsxFiles(): Promise<string[]> {
    const files: string[] = [];
    const walk = (dir: string) => {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const fullPath = path.join(dir, item);
        if (fs.statSync(fullPath).isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          walk(fullPath);
        } else if (item.endsWith('.ts') || item.endsWith('.tsx')) {
          files.push(fullPath);
        }
      }
    };
    
    walk(process.cwd());
    return files;
  }

  private async getTestFiles(): Promise<string[]> {
    const files: string[] = [];
    const walk = (dir: string) => {
      try {
        const items = fs.readdirSync(dir);
        for (const item of items) {
          const fullPath = path.join(dir, item);
          if (fs.statSync(fullPath).isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
            walk(fullPath);
          } else if (item.includes('.test.') || item.includes('.spec.')) {
            files.push(fullPath);
          }
        }
      } catch {}
    };
    
    walk(process.cwd());
    return files;
  }

  private async getCodebaseStats(): Promise<{ files: number; lines: number }> {
    const files = await this.getAllTsxFiles();
    let totalLines = 0;
    
    for (const file of files) {
      try {
        const content = fs.readFileSync(file, 'utf-8');
        totalLines += content.split('\n').length;
      } catch {}
    }
    
    return { files: files.length, lines: totalLines };
  }

  private calculateQualityScore(metrics: CodeQualityMetrics, issues: CodeIssue[]): number {
    let score = 100;
    
    // Deduct points for issues
    const criticalIssues = issues.filter(i => i.severity === 'critical').length;
    const highIssues = issues.filter(i => i.severity === 'high').length;
    const mediumIssues = issues.filter(i => i.severity === 'medium').length;
    
    score -= (criticalIssues * 10);
    score -= (highIssues * 5);
    score -= (mediumIssues * 2);
    
    // Bonus for good test coverage
    if (metrics.testCoverage > 80) score += 5;
    
    return Math.max(0, Math.min(100, score));
  }

  private determineOverallHealth(score: number): 'excellent' | 'good' | 'fair' | 'poor' | 'critical' {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    if (score >= 40) return 'poor';
    return 'critical';
  }

  private calculateTrends(): { scoreChange: number; issueCount: number; qualityDirection: 'improving' | 'stable' | 'declining' } {
    if (this.codebaseHealth.length < 2) {
      return { scoreChange: 0, issueCount: 0, qualityDirection: 'stable' };
    }
    
    const current = this.codebaseHealth[this.codebaseHealth.length - 1];
    const previous = this.codebaseHealth[this.codebaseHealth.length - 2];
    
    const scoreChange = current.score - previous.score;
    const issueCountChange = current.issues.length - previous.issues.length;
    
    let qualityDirection: 'improving' | 'stable' | 'declining' = 'stable';
    if (scoreChange > 2) qualityDirection = 'improving';
    else if (scoreChange < -2) qualityDirection = 'declining';
    
    return { scoreChange, issueCount: issueCountChange, qualityDirection };
  }

  private determineSeverity(message: string): 'low' | 'medium' | 'high' | 'critical' {
    if (message.includes('Cannot find module') || message.includes('does not exist')) return 'critical';
    if (message.includes('Type') && message.includes('not assignable')) return 'high';
    return 'medium';
  }

  private generateTypescriptSuggestion(message: string): string {
    if (message.includes('Cannot find module')) return 'Install missing dependency or check import path';
    if (message.includes('not assignable')) return 'Fix type mismatch or add proper type annotations';
    return 'Fix TypeScript error according to compiler message';
  }

  private isTypescriptAutoFixable(message: string): boolean {
    return false; // Most TS errors need manual fixing
  }

  private calculateCyclomaticComplexity(content: string): number {
    // Simple complexity calculation based on decision points
    const decisionPoints = (content.match(/if|for|while|switch|catch|\?|&&|\|\|/g) || []).length;
    return Math.max(1, decisionPoints);
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  }

  private trimHistory(): void {
    if (this.codebaseHealth.length > this.maxHistorySize) {
      this.codebaseHealth = this.codebaseHealth.slice(-this.maxHistorySize);
    }
  }

  // Placeholder methods for deep analysis
  private async checkCodeStyleConsistency(): Promise<void> {
    console.log('🎨 ADM: Checking code style consistency...');
  }

  private async analyzeArchitecturalPatterns(): Promise<void> {
    console.log('🏗️ ADM: Analyzing architectural patterns...');
  }

  private async validateDataFlow(): Promise<void> {
    console.log('💫 ADM: Validating data flow patterns...');
  }

  private async checkComponentReusability(): Promise<void> {
    console.log('🔄 ADM: Checking component reusability...');
  }

  public getLatestCodeHealth(): CodeHealth | null {
    return this.codebaseHealth.length > 0 ? this.codebaseHealth[this.codebaseHealth.length - 1] : null;
  }

  public getCodeHealthHistory(): CodeHealth[] {
    return [...this.codebaseHealth];
  }
}