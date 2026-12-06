# claude-mods

Moje mody do Claude Code. Każdy mod leży we własnym podfolderze, a plik `.claude-plugin/marketplace.json` wymienia je wszystkie.

## Mody

| Mod | Co robi |
| --- | --- |
| `context-tokens` | Stały pasek nad polem wpisywania: `Kontekst: 45 231 / 1 000 000 tokenów (5%)`. Od 70% okna robi się żółty, od 90% czerwony. Działa w terminalu i w aplikacji desktop. |

## Instalacja

W terminalu, w sesji Claude Code:

```
/plugin install context-tokens --marketplace ConMei/claude-mods
```

Z powłoki:

```
claude plugin install context-tokens --marketplace ConMei/claude-mods
```

W aplikacji desktop (`/plugin` tam nie działa): kliknij + obok pola wpisywania, potem Plugins, Add marketplace z wartością `ConMei/claude-mods`, potem Add plugin.

Po komendzie odpowiedz `y`, żeby dodać marketplace, i wybierz zakres instalacji.

## Dodawanie kolejnych modów

Nowy mod to nowy podfolder z `.claude-plugin/plugin.json` i `hooks/`, plus wpis w `plugins` w `.claude-plugin/marketplace.json`.

## Licencja

MIT
