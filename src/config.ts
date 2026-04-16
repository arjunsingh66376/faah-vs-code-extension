import * as vscode from 'vscode';
import * as path from 'path';
import { Logger } from './utils/logger';

export type TriggerMode = 'onSave' | 'onType';
export type SoundType = 'faah' | 'aahh' | 'nope';

export class Config {
  private static readonly SECTION = 'codeSoundEffects';

  static get enabled(): boolean {
    return vscode.workspace.getConfiguration(this.SECTION).get<boolean>('enabled', true);
  }

  static get triggerMode(): TriggerMode {
    return vscode.workspace.getConfiguration(this.SECTION).get<TriggerMode>('triggerMode', 'onSave');
  }

  static get cooldown(): number {
    return vscode.workspace.getConfiguration(this.SECTION).get<number>('cooldown', 1500);
  }

  static getCustomSound(type: SoundType): string {
    const val = vscode.workspace.getConfiguration(this.SECTION).get<string>(`customSounds.${type}`, '');
    Logger.log(`[Config] getCustomSound(${type}) = "${val}"`);
    return val;
  }

  /**
   * Resolves the absolute path to a sound file, falling back to bundled asset.
   */
  static resolveSoundPath(type: SoundType, extensionPath: string): string {
    const custom = this.getCustomSound(type);
    let resolvedPath: string;
    if (custom) {
      if (path.isAbsolute(custom)) {
        resolvedPath = custom;
      } else {
        resolvedPath = path.join(extensionPath, custom);
      }
      Logger.log(`[Config] Using custom sound: ${resolvedPath}`);
    } else {
      // Fallback to bundled sound
      resolvedPath = path.join(extensionPath, 'assets', 'sounds', `${type}.wav`);
      Logger.log(`[Config] Using bundled fallback sound: ${resolvedPath}`);
    }
    return resolvedPath;
  }

  static async setEnabled(value: boolean): Promise<void> {
    await vscode.workspace.getConfiguration(this.SECTION).update('enabled', value, true);
  }

  static async resetToDefaults(): Promise<void> {
    const config = vscode.workspace.getConfiguration(this.SECTION);
    const defaults = {
      enabled: true,
      triggerMode: 'onSave',
      cooldown: 1500,
      customSounds: { faah: '', aahh: '', nope: '' }
    };
    await Promise.all(
      Object.entries(defaults).map(([key, value]) => config.update(key, value, true))
    );
  }
}