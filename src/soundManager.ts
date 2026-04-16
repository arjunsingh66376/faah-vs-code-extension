import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { play } from 'sound-play';
import { Logger } from './utils/logger';
import { Config, SoundType } from './config';

export class SoundManager {
  private context: vscode.ExtensionContext;
  private lastPlayTime = 0;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  /**
   * Plays the specified sound type, respecting cooldown and configuration.
   */
  async playSound(type: SoundType): Promise<void> {
    Logger.log(`[SoundManager] playSound requested: ${type}`);
    
    if (!Config.enabled) {
      Logger.log(`[SoundManager] Extension disabled, skipping.`);
      return;
    }

    const now = Date.now();
    const cooldown = Config.cooldown;
    const timeSinceLast = now - this.lastPlayTime;
    if (timeSinceLast < cooldown) {
      Logger.log(`[SoundManager] Cooldown active: ${timeSinceLast}ms since last play, need ${cooldown}ms. Skipping.`);
      return;
    }

    const filePath = Config.resolveSoundPath(type, this.context.extensionPath);
    Logger.log(`[SoundManager] Resolved sound path for ${type}: ${filePath}`);

    if (!fs.existsSync(filePath)) {
      Logger.error(`[SoundManager] Sound file does not exist: ${filePath}`);
      vscode.window.showWarningMessage(`Sound file missing: ${path.basename(filePath)}`);
      return;
    }

    try {
      Logger.log(`[SoundManager] Attempting to play: ${filePath}`);
      await play(filePath);
      this.lastPlayTime = now;
      Logger.log(`[SoundManager] Playback successful for ${type}`);
    } catch (err) {
      Logger.error(`[SoundManager] Playback error: ${err}`);
      vscode.window.showErrorMessage(`Failed to play sound: ${err}`);
    }
  }

  /**
   * Test playback using the 'faah' sound.
   */
  async testSound(): Promise<void> {
    Logger.log(`[SoundManager] testSound called.`);
    await this.playSound('faah');
    vscode.window.showInformationMessage('Test sound triggered (faah).');
  }
}