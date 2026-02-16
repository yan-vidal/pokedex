import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { IPokemonService } from './pokemon.service.interface';
import { PokemonService } from './pokemon.service';

describe('PokemonService', () => {
  let service: IPokemonService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: IPokemonService, useClass: PokemonService }
      ]
    });
    service = TestBed.inject(IPokemonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
