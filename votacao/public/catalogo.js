// Catálogo para sugestões e correção de nomes. Pode acrescentar linhas à vontade.
// Formato: "Marca|Perfume|apelido;outro apelido" (apelidos são opcionais)
const lista = {
  designer: `
Dior|Sauvage
Dior|Sauvage Elixir
Dior|Dior Homme Intense
Dior|Fahrenheit
Chanel|Bleu de Chanel|bleu;bdc
Chanel|Allure Homme Sport
Paco Rabanne|1 Million|one million
Paco Rabanne|1 Million Elixir|one million elixir
Paco Rabanne|Invictus
Paco Rabanne|Invictus Victory
Paco Rabanne|Phantom
Carolina Herrera|212 VIP Men|212 vip
Carolina Herrera|212 Men|212
Carolina Herrera|Bad Boy
Jean Paul Gaultier|Le Male
Jean Paul Gaultier|Le Male Elixir
Jean Paul Gaultier|Le Male Le Parfum
Jean Paul Gaultier|Le Beau
Jean Paul Gaultier|Ultra Male
Yves Saint Laurent|Y|ysl y
Yves Saint Laurent|La Nuit de L'Homme
Yves Saint Laurent|MYSLF
Versace|Eros
Versace|Eros Flame
Versace|Dylan Blue
Giorgio Armani|Acqua di Giò|acqua di gio
Giorgio Armani|Acqua di Giò Profumo
Giorgio Armani|Stronger With You
Giorgio Armani|Stronger With You Intensely
Giorgio Armani|Armani Code
Dolce & Gabbana|The One
Dolce & Gabbana|Light Blue
Azzaro|The Most Wanted|most wanted
Azzaro|Wanted
Valentino|Born in Roma Uomo|born in roma
Prada|Luna Rossa Carbon
Prada|L'Homme Prada
Prada|Paradigme
Givenchy|Gentleman
Hermès|Terre d'Hermès
Montblanc|Explorer
Montblanc|Legend
Bvlgari|Man in Black
`,
  nicho: `
Creed|Aventus
Creed|Green Irish Tweed
Creed|Silver Mountain Water
Parfums de Marly|Layton
Parfums de Marly|Pegasus
Parfums de Marly|Herod
Parfums de Marly|Althaïr
Parfums de Marly|Delina
Maison Francis Kurkdjian|Baccarat Rouge 540|br540;baccarat;baccarat rouge
Maison Francis Kurkdjian|Grand Soir
Xerjoff|Erba Pura
Xerjoff|Naxos
Nishane|Hacivat
Nishane|Ani
Initio|Oud for Greatness
Initio|Side Effect
Tom Ford|Tobacco Vanille
Tom Ford|Oud Wood
Tom Ford|Ombré Leather
Louis Vuitton|Imagination
Louis Vuitton|Ombre Nomade
Mancera|Cedrat Boise
Mancera|Instant Crush
Montale|Arabians Tonka
Kilian|Angels' Share
Amouage|Interlude Man
Amouage|Reflection Man
Roja|Elysium
Orto Parisi|Megamare
Le Labo|Santal 33
`,
  nacional: `
O Boticário|Malbec
O Boticário|Malbec Gold
O Boticário|Malbec X
O Boticário|Malbec Club
O Boticário|Zaad
O Boticário|Zaad Mondo
O Boticário|Quasar
O Boticário|Arbo
O Boticário|Egeo
O Boticário|Lily
O Boticário|Floratta
O Boticário|Coffee Man
Natura|Essencial
Natura|Essencial Oud
Natura|Homem
Natura|Kaiak
Natura|Ilía
Natura|Luna
Natura|Una
Eudora|Club 6
Eudora|Imensi
Eudora|Eau de Lyra|lyra
`,
  arabe: `
Lattafa|Khamrah
Lattafa|Khamrah Qahwa
Lattafa|Asad
Lattafa|Asad Zanzibar
Lattafa|Yara
Lattafa|Fakhar
Lattafa|Bade'e Al Oud Honor & Glory|honor and glory
Lattafa|Bade'e Al Oud Oud for Glory|oud for glory
Lattafa|Qaed Al Fursan
Armaf|Club de Nuit Intense Man|club de nuit;cdnim;cdn
Armaf|Club de Nuit Sillage
Armaf|Club de Nuit Milestone
Armaf|Odyssey Mandarin Sky
Afnan|9 PM
Afnan|9 AM Dive
Afnan|Supremacy Silver
Afnan|Supremacy Not Only Intense|supremacy noi
Al Haramain|Amber Oud Gold Edition|amber oud gold
Al Haramain|L'Aventure
Maison Alhambra|Jean Lowe Immortel|jean lowe
Maison Alhambra|Salvo
Rasasi|Hawas
Rasasi|Hawas Ice
French Avenue|Liquid Brun
`,
  feminino: `
Lancôme|La Vie Est Belle
Carolina Herrera|Good Girl
Carolina Herrera|212 VIP Rosé
Yves Saint Laurent|Libre
Yves Saint Laurent|Black Opium
Dior|J'adore
Dior|Miss Dior
Chanel|Coco Mademoiselle
Chanel|Chanel N°5|chanel 5
Jean Paul Gaultier|Scandal
Jean Paul Gaultier|La Belle
Paco Rabanne|Olympéa
Paco Rabanne|Fame
Prada|Paradoxe
Giorgio Armani|My Way
Giorgio Armani|Sì
Viktor & Rolf|Flowerbomb
Mugler|Alien
`,
  // Contratipos variam muito de casa para casa: aqui o texto é agrupado pelo que for escrito.
  ct: ``,
};

// Outras formas de escrever cada marca
export const MARCAS = {
  "Paco Rabanne": ["Rabanne"],
  "Yves Saint Laurent": ["YSL"],
  "Jean Paul Gaultier": ["JPG", "Gaultier"],
  "Giorgio Armani": ["Armani"],
  "Dolce & Gabbana": ["D&G", "Dolce Gabbana"],
  "Maison Francis Kurkdjian": ["MFK", "Kurkdjian"],
  "Parfums de Marly": ["PDM", "Marly"],
  "O Boticário": ["Boticário"],
  "Louis Vuitton": ["LV"],
  "Carolina Herrera": ["CH"],
  "Maison Alhambra": ["Alhambra"],
};

export const CATALOGO = Object.entries(lista).flatMap(([tipo, texto]) =>
  texto.trim().split("\n").filter(Boolean).map((linha) => {
    const [marca, nome, apelidos] = linha.split("|");
    return { tipo, marca, nome, apelidos: apelidos ? apelidos.split(";") : [] };
  })
);
