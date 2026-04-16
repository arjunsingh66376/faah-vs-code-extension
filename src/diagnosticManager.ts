import * as vscode from 'vscode';
import { Logger } from './utils/logger';
import { SoundManager } from './soundManager';

/**
 * Unique identifier for a diagnostic, based on source, code, and message.
 */
function getDiagnosticKey(diagnostic: vscode.Diagnostic): string {
  const source = diagnostic.source || 'unknown';
  const code = diagnostic.code?.toString() || 'no-code';
  const message = diagnostic.message;
  return `${source}|${code}|${message}`;
}

export class DiagnosticManager {
  private soundManager: SoundManager;

  // State for smart sound behavior
  private seenErrorKeys = new Set<string>();
  private lastPlayedKey: string | null = null;
  private alternateFlag = false; // true -> play 'aahh', false -> 'faah'

  // Prevent multiple sounds per update cycle
  private processingGate = false;

  constructor(soundManager: SoundManager) {
    this.soundManager = soundManager;
  }

  /**
   * Process a diagnostics change event. Only the first eligible diagnostic triggers a sound.
   */
  async handleDiagnosticsChange(event: vscode.DiagnosticChangeEvent): Promise<void> {
    Logger.log(`[DiagnosticManager] handleDiagnosticsChange called with ${event.uris.length} URIs`);
    
    if (this.processingGate) {
      Logger.log(`[DiagnosticManager] Processing gate closed, skipping.`);
      return;
    }
    this.processingGate = true;

    try {
      for (const uri of event.uris) {
        const diagnostics = vscode.languages.getDiagnostics(uri);
        Logger.log(`[DiagnosticManager] URI: ${uri.fsPath} - Total diagnostics: ${diagnostics.length}`);
        
        // Only consider error severity
        const errors = diagnostics.filter(d => {
          const isError = d.severity === vscode.DiagnosticSeverity.Error;
          if (!isError) {
            Logger.log(`[DiagnosticManager] Skipping non-error: severity=${d.severity}, message="${d.message}"`);
          }
          return isError;
        });
        
        Logger.log(`[DiagnosticManager] Found ${errors.length} errors for ${uri.fsPath}`);

        if (errors.length === 0) {
          continue;
        }

        // Log each error for debugging
        errors.forEach((err, idx) => {
          const key = getDiagnosticKey(err);
          Logger.log(`[DiagnosticManager] Error #${idx+1}: key="${key}", message="${err.message}"`);
        });

        // Process only the first error that meets criteria
        for (const error of errors) {
          const key = getDiagnosticKey(error);
          const isNew = !this.seenErrorKeys.has(key);
          const isConsecutiveSame = (key === this.lastPlayedKey);

          Logger.log(`[DiagnosticManager] Evaluating error key="${key}"`);
          Logger.log(`[DiagnosticManager]   isNew: ${isNew}, isConsecutiveSame: ${isConsecutiveSame}`);
          Logger.log(`[DiagnosticManager]   lastPlayedKey: ${this.lastPlayedKey || 'null'}`);
          Logger.log(`[DiagnosticManager]   seen keys count: ${this.seenErrorKeys.size}`);

          if (isNew) {
            // Brand new error → alternate between faah and aahh
            const soundType = this.alternateFlag ? 'aahh' : 'faah';
            Logger.log(`[DiagnosticManager] New error! Playing sound: ${soundType} (alternateFlag=${this.alternateFlag})`);
            await this.soundManager.playSound(soundType);
            this.alternateFlag = !this.alternateFlag;
            this.seenErrorKeys.add(key);
          } else {
            // Seen before → play nope
            Logger.log(`[DiagnosticManager] Repeated/seen error. Playing sound: nope`);
            await this.soundManager.playSound('nope');
          }

          // Update last played key
          this.lastPlayedKey = key;
          Logger.log(`[DiagnosticManager] Updated lastPlayedKey to: ${key}`);
          // Only process the first qualifying diagnostic per cycle
          return;
        }
      }
      Logger.log(`[DiagnosticManager] No qualifying errors found in any URI.`);
    } finally {
      this.processingGate = false;
      Logger.log(`[DiagnosticManager] Processing gate released.`);
    }
  }

  /**
   * Reset internal state (e.g., when settings are reloaded).
   */
  reset(): void {
    this.seenErrorKeys.clear();
    this.lastPlayedKey = null;
    this.alternateFlag = false;
    Logger.log('Diagnostic state reset.');
  }

  /**
   * Optional: Clear state for a specific file when closed.
   */
  clearFile(uri: vscode.Uri): void {
    Logger.log(`Clearing state for closed file: ${uri.fsPath}`);
  }
}