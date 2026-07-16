import type { RemoteCommand } from '../shared/types.js';
import type { CommandActionName } from './command-vocabulary.js';

export type CommandStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export interface CommandData {
  tabId?: number;
  id?: string;
  injectionId?: string;
  parameters?: StationInjectionParameter[];
  [key: string]: unknown;
}

export interface StationInjectionParameter {
  injectionParameterId?: string;
  value?: unknown;
  actionValue?: unknown;
  [key: string]: unknown;
}

export interface InjectionParameterDefinition {
  id?: string;
  key?: string;
  value?: unknown;
  [key: string]: unknown;
}

export interface InjectionActionDefinition {
  parameters?: InjectionParameterDefinition[];
  subActions?: InjectionActionDefinition[];
  [key: string]: unknown;
}

export interface InjectionDefinition {
  id?: string;
  actions?: InjectionActionDefinition[];
  [key: string]: unknown;
}

export interface SiteDefinition {
  id?: string;
  urls?: Array<{ id?: string; url?: string }>;
  injections?: InjectionDefinition[];
  [key: string]: unknown;
}

export interface CommandExecutionContext {
  command: RemoteCommand;
  action: CommandActionName;
  data: CommandData;
}

export interface CommandHandler {
  readonly actions: readonly CommandActionName[];
  execute(context: CommandExecutionContext): Promise<RemoteCommand>;
}
