import { NgModule } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { RouterModule } from "@angular/router";
import { provideHttpClient, withInterceptors } from "@angular/common/http";

import { routes } from './pokedex-app.routes';
import { PokedexAppComponent } from "./pokedex-app.component";
import { PokedexShellComponent } from "./components/pokedex-shell/pokedex-shell.component";

import { PokemonService } from "./services/pokemon.service";
import { ThemeService } from "./services/theme.service";
import { PokedexInteractionService } from "./services/pokedex-interaction.service";
import { AuthService } from "./services/auth.service";
import { SfxService } from "./services/sfx.service";
import { AudioSettingsService } from "./services/audio-settings.service";
import { CryAudioService } from "./services/cry-audio.service";
import { AudioCoreService } from "./services/audio-core.service";
import { PokedexLiveAudioService } from "./services/pokedex-live-audio.service";
import { PokedexWebSocketService } from "./services/pokedex-websocket.service";
import { UserSecretService } from "./services/user-secret.service";
import { UserSettingsService } from "./services/user-settings.service";

import { IPokemonService } from "./services/pokemon.service.interface";
import { IThemeService } from "./services/theme.service.interface";
import { IPokedexInteractionService } from "./services/pokedex-interaction.service.interface";
import { IAuthService } from "./services/auth.service.interface";
import { ISfxService } from "./services/sfx.service.interface";
import { IAudioSettingsService } from "./services/audio-settings.service.interface";
import { ICryAudioService } from "./services/cry-audio.service.interface";
import { IAudioCoreService } from "./services/audio-core.service.interface";
import { IPokedexLiveAudioService } from "./services/pokedex-live-audio.service.interface";
import { IPokedexWebSocketService } from "./services/pokedex-websocket.service.interface";
import { IUserSecretService } from "./services/user-secret.service.interface";
import { IUserSettingsService } from "./services/user-settings.service.interface";

import { authInterceptor } from "./interceptors/auth.interceptor";

@NgModule({
  imports: [
    BrowserModule,
    RouterModule.forRoot(routes),
    PokedexShellComponent,
  ],
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: IPokemonService, useClass: PokemonService },
    { provide: IThemeService, useClass: ThemeService },
    { provide: IPokedexInteractionService, useClass: PokedexInteractionService },
    { provide: IAuthService, useClass: AuthService },
    { provide: ISfxService, useClass: SfxService },
    { provide: IAudioSettingsService, useClass: AudioSettingsService },
    { provide: ICryAudioService, useClass: CryAudioService },
    { provide: IAudioCoreService, useClass: AudioCoreService },
    { provide: IPokedexLiveAudioService, useClass: PokedexLiveAudioService },
    { provide: IPokedexWebSocketService, useClass: PokedexWebSocketService },
    { provide: IUserSecretService, useClass: UserSecretService },
    { provide: IUserSettingsService, useClass: UserSettingsService }
  ],
  declarations: [
    PokedexAppComponent,
  ],
  bootstrap: [PokedexAppComponent],
})
export class PokedexAppModule {}
