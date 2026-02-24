export type PokedexTheme = 'red' | 'yellow' | 'green';
export type ScreenMode = 'dark' | 'retro';

export interface IAudioSettings {
  uiVolume: number;
  criesVolume: number;
}

export interface IImageSettings {
  crtEnabled: boolean;
  screenMode: ScreenMode;
  pokedexTheme: PokedexTheme;
}

export interface IIASettings {
  selectedMode: 'audio' | 'live' | 'text';
  selectedProvider: string;
}

export interface IProfileSettings {
  email: string;
  avatarUrl: string;
}

export interface IUserSettings {
  audio: IAudioSettings;
  image: IImageSettings;
  ia: IIASettings;
  profile: IProfileSettings;
}

export type PartialUserSettings = Partial<{
  audio: Partial<IAudioSettings>;
  image: Partial<IImageSettings>;
  ia: Partial<IIASettings>;
  profile: Partial<IProfileSettings>;
}>;
