SmoothFrames - 2x frame-interpolatie voor video in je browser
==============================================================

Installeren of bijwerken (altijd hetzelfde)
  1. Pak de zip uit.
  2. Dubbelklik install.bat.
     - Eerste keer: kopieert naar %LOCALAPPDATA%\SmoothFrames en opent chrome://extensions.
       Zet Ontwikkelaarsmodus aan -> Uitgepakte extensie laden -> kies de map die opent.
     - Update: vervangt de bestanden in dezelfde map. De extensie herlaadt zichzelf binnen
       ~30 seconden. Ververs open videotabbladen (F5). Instellingen blijven bewaard.
  Oude versies hoef je niet te verwijderen: het is steeds dezelfde map en dezelfde extensie.
  (Overgang van versie 1.0.0 naar 1.1.0: klik eenmalig op het herlaad-icoon op chrome://extensions
   of herstart Chrome. Vanaf 1.1.0 gaat het vanzelf.)

Gebruiken
  - Open een video (YouTube e.d.). Linksboven verschijnt even "SmoothFrames 30 -> 60 fps".
  - Klik op het extensie-icoon voor snelle opties; "Geavanceerde instellingen" opent de volledige
    optiepagina (zoekafstand in px, blokgrootte, terugval, scenewissel, prestaties).
  - Aan/uit: Alt+Shift+S.

Wat het wel en niet doet
  - Klassieke bewegingsinterpolatie in WebGL2 (geen AI), volledig lokaal op je GPU.
  - Beeld loopt ~1 frame achter op het geluid (nodig om tussen twee frames te kunnen interpoleren).
  - Doet niets bij video's die al (bijna) zo snel zijn als je scherm (60 fps op 60 Hz).
  - Werkt niet op DRM-video (Netflix, Disney+ ...): niet uitleesbaar.
  - Video's met de standaard browserbediening: onderste strook blijft ongewijzigd zodat de knoppen zichtbaar blijven.
  - Lokale bestanden (file://): zet bij de extensie "Toegang tot bestands-URL's toestaan" aan.

Versie 1.1.0
  - Nieuw bewegingsalgoritme: 3 niveaus (tot ~320 px per frame), buren en vorig frame als startpunt,
    vectoren in beide richtingen, zachte terugval op het originele frame, scenewissel-detectie.
  - Optiepagina met profielen (Snel / Gebalanceerd / Maximaal) en alle waarden zelf instelbaar.
  - Automatische update-herlading.
