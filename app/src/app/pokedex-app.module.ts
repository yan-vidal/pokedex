import { NgModule } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { RouterModule } from "@angular/router";
import { provideHttpClient, withInterceptors } from "@angular/common/http";

import { routes } from './pokedex-app.routes';
import { PokedexAppComponent } from "./pokedex-app.component";
import { IPokemonService } from "./services/pokemon.service.interface";
import { PokemonService } from "./services/pokemon.service";
import { IThemeService } from "./services/theme.service.interface";
import { ThemeService } from "./services/theme.service";
import { IPokedexInteractionService } from "./services/pokedex-interaction.service.interface";
import { PokedexInteractionService } from "./services/pokedex-interaction.service";
import { PokedexShellComponent } from "./components/pokedex-shell/pokedex-shell.component";
import { IAuthService } from "./services/auth.service.interface";
import { AuthService } from "./services/auth.service";
import { ISfxService } from "./services/sfx.service.interface";
import { SfxService } from "./services/sfx.service";
import { IAudioSettingsService } from "./services/audio-settings.service.interface";
import { AudioSettingsService } from "./services/audio-settings.service";
import { ICryAudioService } from "./services/cry-audio.service.interface";
import { CryAudioService } from "./services/cry-audio.service";
import { IAudioCoreService } from "./services/audio-core.service.interface";
import { AudioCoreService } from "./services/audio-core.service";
import { IPokedexLiveAudioService } from "./services/pokedex-live-audio.service.interface";
import { PokedexLiveAudioService } from "./services/pokedex-live-audio.service";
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
    { provide: IPokedexLiveAudioService, useClass: PokedexLiveAudioService }
  ],
  declarations: [
    PokedexAppComponent,
  ],
  bootstrap: [PokedexAppComponent],
})
export class PokedexAppModule {}
