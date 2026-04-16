import * as vscode from 'vscode';
import { Logger } from './utils/logger';
import { debounce } from './utils/debounce';
import { Config } from './config';
import { SoundManager } from './soundManager';
import { DiagnosticManager } from './diagnosticManager';

let diagnosticManager: DiagnosticManager;
let soundManager: SoundManager;
let debouncedDiagnosticsHandler: (event: vscode.DiagnosticChangeEvent) => void;

export function activate(context: vscode.ExtensionContext) {
  Logger.init(context);
  Logger.log('=== Code Sound Effects v2 ACTIVATED ===');
  Logger.log(`Extension path: ${context.extensionPath}`);
  Logger.log(`Trigger mode: ${Config.triggerMode}`);
  Logger.log(`Cooldown: ${Config.cooldown}ms`);
  Logger.log(`Enabled: ${Config.enabled}`);

  soundManager = new SoundManager(context);
  diagnosticManager = new DiagnosticManager(soundManager);

  // Debounced handler for onType mode
  debouncedDiagnosticsHandler = debounce((event: vscode.DiagnosticChangeEvent) => {
    Logger.log(`[onType] Diagnostics changed, URIs: ${event.uris.map(u => u.fsPath).join(', ')}`);
    diagnosticManager.handleDiagnosticsChange(event);
  }, 500);

  // Subscribe to diagnostics changes
  context.subscriptions.push(
    vscode.languages.onDidChangeDiagnostics(event => {
      if (Config.triggerMode === 'onType') {
        debouncedDiagnosticsHandler(event);
      } else {
        Logger.log(`[Diagnostics Event] Received but triggerMode is 'onSave', ignoring. URIs: ${event.uris.map(u => u.fsPath).join(', ')}`);
      }
    })
  );

  // Handle onSave mode
  context.subscriptions.push(
    vscode.workspace.onWillSaveTextDocument(e => {
      Logger.log(`[onWillSave] Document about to save: ${e.document.uri.fsPath}`);
      if (Config.triggerMode !== 'onSave') {
        Logger.log(`[onWillSave] triggerMode is not 'onSave', skipping.`);
        return;
      }
      e.waitUntil(
        (async () => {
          // Allow diagnostics to update after save
          await new Promise(resolve => setTimeout(resolve, 150));
          const uri = e.document.uri;
          Logger.log(`[onWillSave] Checking diagnostics for: ${uri.fsPath}`);
          const fakeEvent: vscode.DiagnosticChangeEvent = { uris: [uri] };
          await diagnosticManager.handleDiagnosticsChange(fakeEvent);
        })()
      );
    })
  );

  // Clean up when a document is closed
  context.subscriptions.push(
    vscode.workspace.onDidCloseTextDocument(doc => {
      diagnosticManager.clearFile(doc.uri);
    })
  );

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSoundEffects.toggle', toggleExtension),
    vscode.commands.registerCommand('codeSoundEffects.reloadSounds', reloadSounds),
    vscode.commands.registerCommand('codeSoundEffects.testSound', testSound),
    vscode.commands.registerCommand('codeSoundEffects.resetSettings', resetSettings)
  );

  Logger.log('Extension ready. Waiting for diagnostics...');
}

async function toggleExtension() {
  const current = Config.enabled;
  await Config.setEnabled(!current);
  Logger.log(`Extension ${!current ? 'enabled' : 'disabled'}`);
  vscode.window.showInformationMessage(`Sound effects ${!current ? 'enabled' : 'disabled'}`);
}

function reloadSounds() {
  Logger.log('Reloading sound configuration and resetting state.');
  diagnosticManager.reset();
  vscode.window.showInformationMessage('Sound configuration reloaded.');
}

async function testSound() {
  Logger.log('Test sound command triggered.');
  await soundManager.testSound();
}

async function resetSettings() {
  await Config.resetToDefaults();
  diagnosticManager.reset();
  Logger.log('Settings reset to defaults.');
  vscode.window.showInformationMessage('Settings reset to defaults.');
}

export function deactivate() {
  Logger.log('Extension deactivated');
}