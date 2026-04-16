import * as vscode from 'vscode';

export class Logger {
  private static outputChannel: vscode.OutputChannel;

  static init(context: vscode.ExtensionContext) {
    this.outputChannel = vscode.window.createOutputChannel('Code Sound Effects');
    context.subscriptions.push(this.outputChannel);
  }

  static log(message: string) {
    this.outputChannel.appendLine(`[${new Date().toISOString()}] ${message}`);
  }

  static warn(message: string) {
    this.outputChannel.appendLine(`[WARN] ${message}`);
  }

  static error(message: string) {
    this.outputChannel.appendLine(`[ERROR] ${message}`);
  }
}