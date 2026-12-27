SmoothFrames 2.3.2
==================

Installeren en bijwerken

- Start install.bat op Windows om de extensie naar %LOCALAPPDATA%\SmoothFrames
  te kopiëren. Gebruik bij de eerste installatie in chrome://extensions de
  ontwikkelaarsmodus en kies 'Uitgepakte extensie laden'.
- Je kunt ook rechtstreeks de map smoothframes met manifest.json laden.
  Gebruik bij een update dezelfde installatiemap om je instellingen te behouden.
  Klik op het herlaad-icoon in de browser als de extensie nog de vorige versie
  toont. Ververs daarna de open videotabbladen.
- Staat bij de extensiedetails 'Geladen via: ~\AppData\Local\SmoothFrames'?
  Start vanuit deze projectmap eerst install.bat. Herladen leest alleen de
  bestanden uit de installatiemap.

Gebruik

- Alt+Shift+S schakelt SmoothFrames om. De popup geeft toegang tot de modus,
  het profiel en de geavanceerde instellingen.
- Snel gebruikt een half zo breed en half zo hoog bewegingsveld met blokken
  van 32 px. Gebalanceerd gebruikt blokken van 16 px en schaalt het veld
  terug bij een videobreedte boven 1280 px. Maximaal gebruikt blokken van 8 px,
  het grootste zoekbereik en het volledige bewegingsveld tot 4K UHD.
  Een groter bewegingsveld vraagt meer GPU-tijd. Je kiest het aantal
  tussenbeelden apart van het profiel.
- Kies in Geavanceerde instellingen een profiel en klik op Maak eigen
  profiel om die waarden als startpunt te gebruiken. Pas de waarden aan
  onder Eigen profiel. Je eigen profiel blijft bewaard als je naar Snel,
  Gebalanceerd of Maximaal wisselt.
- De fps-melding geeft een geschatte bronfrequentie en een doel. De werkelijke
  uitvoer hangt af van de bron, de schermfrequentie en de beschikbare GPU-tijd.
- Interpolatie gebeurt lokaal met WebGL2. Het beeld kan ongeveer één bronframe
  achterlopen op het geluid, of twee met lookahead. Zet lookahead uit in de
  geavanceerde instellingen als die extra vertraging stoort.
- Op een 60Hz-scherm heeft interpolatie van 60fps-video weinig nut. Bij
  beveiligde video, Picture-in-Picture en video die zelf beeldvullend wordt,
  blijft de originele video zichtbaar. Bij native bediening blijft de onderste
  strook vrij voor de knoppen. Voor file:// is toegang tot bestands-URL's nodig.

Samenvoeging van 2.1 en 2.2

De originele map behoudt de Windows-installer en extensie-instellingen.
De versie uit smoothFrames2.0 levert betere timing bij 2x/3x/4x, herstel na
pauzeren, zoeken of gemiste bronframes, lagere GPU-belasting op hogere
resoluties en een shaderfix voor statische overlays.

In 2.3 wordt verouderde bewegingshistorie na een onderbreking overgeslagen en
blijven bestaande GPU-buffers bij pauzeren of zoeken herbruikbaar. Harde
scènewissels worden ook op kleur gecontroleerd en komen op het frame waarop
de volgende scène begint. Verwijderde spelers ruimen meteen hun callbacks en
GPU-buffers op. Een opnieuw ingevoegde speler wordt opnieuw gedetecteerd.

In 2.3.2 krijgen zichtbare pixels voorrang als een bewegend object een deel van
het beeld bedekt. Bij een onbetrouwbare schatting en een groot kleurverschil
wordt een origineel beeld herhaald om dubbele randen te beperken. Dat kan bij
snelle beweging zichtbaar zijn als een korte sprong.

Controle

Draai vanuit de repository node SmoothFrames/tests/smoke.cjs voor controle
van de JavaScript-syntax, manifestpaden, de ringbuffer en het herstel van de
bewegingshistorie.
Open tests/occlusie.html in Chrome voor de WebGL-controle van zichtbare pixels
en terugval bij een groot kleurverschil.
