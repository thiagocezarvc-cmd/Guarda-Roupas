// Catálogo, constantes e dados fixos (roupas, ocasiões, cores, viagem)
const OC0={casual:"Saída casual",encontro:"Encontro",trabalho:"Trabalho",casamento:"Casamento",paddock:"Paddock",coquetel:"Coquetel",passeio:"Passeio e viagem",piscina:"Praia e piscina",treino:"Treino"};
const OC=new Proxy(OC0,{get:(t,k)=>typeof k==="string"&&!(k in t)?k:t[k]});
const CAT={top:"Blusas",bottom:"Calças e shorts",shoe:"Calçados",watch:"Relógios",cap:"Bonés",glass:"Óculos",sock:"Meias"};
const COL={marinho:["Azul-marinho","#1f2946"],preto:["Preto","#161616"],branco:["Branco","#fafafa"],bege:["Bege","#d6c4a5"],cinza:["Cinza","#8b8b8b"],terracota:["Terracota","#ab552d"],marrom:["Marrom","#5a3a28"],rosa:["Rosa bebê","#f3c4d3"],azulbebe:["Azul bebê","#9bb5dd"],verde:["Verde","#2f6a45"],bordo:["Bordô","#6e2433"],militar:["Verde militar","#3d4a28"],jeans:["Jeans claro","#a9bdcf"],amarelo:["Amarelo","#f2d675"],royal:["Azul royal","#2a2f9e"],menta:["Verde menta","#b5d3bd"],vermelho:["Vermelho","#b3262b"],laranja:["Laranja","#e07a2f"],roxo:["Roxo","#5d3a7e"],azul:["Azul","#2f6fc0"],cinzaclaro:["Cinza claro","#cfcfcf"],creme:["Creme","#f0e6cf"],multi:["Estampada / várias cores","#b8a98f"]};
const PAIR={marinho:["branco","bege","preto","cinza","rosa","azulbebe","terracota"],preto:["branco","bege","cinza","marinho","terracota"],branco:["marinho","preto","bege","cinza","terracota","marrom","rosa","azulbebe"],bege:["marinho","preto","branco","marrom","terracota"],cinza:["branco","preto","marinho","terracota","rosa"],terracota:["bege","marinho","cinza","branco","preto"],marrom:["bege","branco"],rosa:["marinho","branco","cinza"],azulbebe:["marinho","branco","bege"],verde:["branco","preto","bege"],bordo:["bege","branco","preto","cinza","marinho"],militar:["bege","branco","preto","marrom"],jeans:["preto","branco","marinho","militar","bordo","cinza","bege"],amarelo:["branco","jeans","marinho","preto","marrom","bege"],royal:["branco","preto","bege","jeans"],menta:["branco","bege","marrom","jeans","preto"],vermelho:["branco","preto","marinho","jeans","cinza"],laranja:["marinho","branco","jeans","bege"],roxo:["branco","cinza","preto","bege"],azul:["branco","bege","cinza","preto","jeans"],cinzaclaro:["marinho","preto","branco","bordo","jeans"],creme:["marinho","marrom","preto","militar","jeans","bordo"],multi:["preto","branco","jeans","marinho","bege"]};
const B=(id,cat,name,color,oc,x)=>({id,cat,name,color,oc:oc.split(" ").filter(Boolean),src:"img/"+id+".webp",...x});
const BASE=[
B("t_off","top","Camiseta off-white","branco","casual encontro passeio piscina"),B("t_navy","top","Camiseta marinho canelada","marinho","casual encontro passeio piscina"),
B("t_rust","top","Camiseta terracota","terracota","casual passeio piscina trabalho"),B("t_polo","top","Polo preta","preto","casual encontro trabalho passeio piscina casamento"),
B("t_henley","top","Preta gola padre","preto","encontro trabalho casamento casual"),B("sweater","top","Suéter marinho","marinho","casual encontro trabalho",{cold:1}),
B("r_white","top","Regata branca","branco","treino piscina",{src:"img/r_white2.webp"}),B("r_black","top","Regata preta","preto","treino piscina",{src:"img/r_black2.webp"}),B("r_brown","top","Regata marrom","marrom","treino piscina",{src:"img/r_brown2.webp"}),
B("p_navy","bottom","Calça marinho","marinho","encontro trabalho casamento casual",{long:1}),B("p_black","bottom","Calça preta","preto","encontro trabalho casamento",{long:1}),B("p_beige","bottom","Calça bege","bege","casual encontro trabalho passeio",{long:1}),
B("b_grey","bottom","Bermuda cinza sarja","cinza","casual passeio"),B("b_black","bottom","Short preto","preto","casual passeio"),B("b_linen","bottom","Short de linho","bege","casual passeio"),
B("s_beige","bottom","Short bege leve","bege","piscina passeio"),B("s_navy","bottom","Short banho marinho","marinho","piscina"),B("s_pink","bottom","Short banho rosa","rosa","piscina"),B("s_grey","bottom","Short cinza ZZ","cinza","piscina treino"),
B("sh_white","shoe","Tênis branco","branco","casual encontro trabalho passeio"),B("sh_black","shoe","Tênis preto","preto","casual encontro trabalho casamento passeio"),B("sh_beige","shoe","Slip-on bege","bege","casual encontro trabalho passeio"),
B("sh_run","shoe","Tênis de corrida","cinza","treino"),B("flip","shoe","Chinelo branco","branco","piscina"),
B("w_green","watch","Relógio verde","verde","encontro casamento casual trabalho"),B("w_seiko","watch","Seiko","cinza","casual passeio trabalho encontro"),B("w_brown","watch","Couro marrom","marrom","encontro casual trabalho casamento passeio"),B("w_square","watch","Relógio quadrado","cinza","trabalho casual"),
B("cap_navy","cap","Boné marinho","marinho","casual passeio piscina treino",{src:"img/cap_navy2.webp"}),B("cap_beige","cap","Boné bege","bege","casual passeio piscina treino",{src:"img/cap_beige2.webp"}),
B("cap_ny","cap","Boné NY verde","verde","casual passeio piscina",{src:"img/cap_ny2.webp"}),
B("df_navy","top","Dry fit marinho Nike","marinho","treino passeio",{src:"img/df_navy2.webp"}),B("df_white","top","Dry fit branca Dukes","branco","treino passeio",{src:"img/df_white2.webp"}),B("df_brown","top","Dry fit marrom Dukes","marrom","treino passeio",{src:"img/df_brown2.webp"}),
B("t_navy3","top","Camiseta marinho lisa","marinho","casual encontro trabalho passeio piscina"),B("t_black","top","Camiseta preta slim","preto","casual encontro passeio trabalho"),
B("t_wine","top","Camiseta bordô","bordo","casual encontro passeio trabalho"),B("t_olive","top","Camiseta verde militar","militar","casual encontro passeio piscina trabalho"),
B("gl_moscot","glass","Óculos Moscot","preto","casual passeio piscina encontro"),
B("p_jeans","bottom","Calça jeans clara","jeans","casual encontro passeio",{long:1}),
B("s_zz","bottom","Short preto ZZ","preto","piscina treino"),
B("gl_wood","glass","Óculos madeira","preto","casual passeio piscina"),B("gl_grey","glass","Ray-Ban cinza","cinza","casual passeio encontro trabalho piscina"),
B("socks","sock","Meias brancas","branco","treino")];
// Letícia's wardrobe is kept apart: never enters Thiago's looks, colour guide or packing list
const HER=[["l_halter","Regata branca gola alta","branco"],["l_amarrar","Blusa branca de amarrar","branco"],["l_trico","Blusa de tricô off-white","bege"],["l_rose","Regata rosê","rosa"]].map(([id,name,color])=>B(id,"top",name,color,"casual encontro passeio")).concat([
["l_peplum","top","Blusa preta peplum","preto","casual encontro passeio"],
["l_gola","top","Blusa preta gola alta manga longa","preto","casual encontro passeio"],
["l_amarela","top","Blusa amarela de alça","amarelo","casual encontro passeio"],
["l_royal","top","Blusa azul royal assimétrica","royal","casual encontro passeio"],
["l_ombro","top","Blusa marrom um ombro só","marrom","casual encontro passeio"],
["l_listrada","top","Camisa listrada manga curta","branco","casual encontro passeio"],
["l_frente","top","Blusa amarelo-clara frente única","amarelo","casual encontro passeio"],
["l_reglist","top","Regata preta listrada","preto","casual encontro passeio"],
["l_menta","top","Blusa verde menta um ombro só","menta","casual encontro passeio"],
["l_canelada","top","Regata marrom canelada","marrom","casual encontro passeio"],
["l_body","top","Body preto","preto","casual encontro passeio"],
["l_jpreta","bottom","Calça jeans preta","preto","casual encontro passeio"],
["l_jescura","bottom","Calça jeans azul escura","marinho","casual encontro passeio"],
["l_jclara","bottom","Calça jeans clara","jeans","casual encontro passeio"],
["l_croche","bottom","Calça de crochê bege","bege","casual encontro passeio"],
["l_nude","bottom","Calça nude de elástico","bege","casual encontro passeio"],
["l_alfa","bottom","Calça branca de alfaiataria","branco","casual encontro passeio"],
["l_fluida","bottom","Calça preta fluida","preto","casual encontro passeio"],
["l_saia","bottom","Saia longa branca em babados","branco","casual encontro passeio"],
["l_smarinho","bottom","Short marinho com cinto","marinho","casual encontro passeio"],
["l_smarrom","bottom","Short marrom","marrom","casual encontro passeio"],
["l_smenta","bottom","Short verde menta","menta","casual encontro passeio"],
["l_sjeans","bottom","Short jeans preto com renda","preto","casual encontro passeio"],
["l_snude","bottom","Short nude","bege","casual encontro passeio"],
["l_spreto","bottom","Short preto de alfaiataria","preto","casual encontro passeio"],
["l_bbordo","swim","Biquíni bordô","bordo","piscina"],
["l_bagua","swim","Biquíni verde-água","menta","piscina"],
["l_boff","swim","Biquíni champanhe","bege","piscina"],
["l_bmarinho","swim","Biquíni azul-marinho","marinho","piscina"],
["l_bmarrom","swim","Biquíni marrom canelado","marrom","piscina"],
["l_rasteira","shoe","Rasteira preta Moleca","preto","casual encontro passeio piscina"],
["l_sandalia","shoe","Sandália branca com pedrarias","branco","casual encontro passeio"],
["l_samba","shoe","Tênis Adidas Samba branco","branco","casual encontro passeio"],
["l_chinelo","shoe","Chinelo preto com brilho","preto","piscina passeio"],
["l_bolsa","bag","Bolsa preta matelassê Santa Lolla","preto","casual encontro passeio"],
["l_oculos","acc","Óculos de sol redondo","preto","casual encontro passeio piscina"],
["l_cdourado","acc","Cinto preto fivela dourada","preto","casual encontro passeio"],
["l_cprata","acc","Cinto de couro fivela prata","preto","casual encontro passeio"],
["l_cbronze","acc","Cinto preto fivela bronze","preto","casual encontro passeio"],
["l_cfino","acc","Cinto fino marrom","marrom","casual encontro passeio"]
].map(([id,cat,name,color,o])=>B(id,cat,name,color,o)));
const CATL={top:"Blusas",bottom:"Calças, shorts e saias",dress:"Vestidos",swim:"Biquínis",shoe:"Calçados",bag:"Bolsas",acc:"Acessórios"};
const LOOK={casual:["Casual","Leve, sem esforço"],encontro:["Encontro","Para uma noite especial"],trabalho:["Trabalho","Alinhado e discreto"],casamento:["Festa","Esporte fino"],paddock:["Paddock","Autódromo e boxes, com chuva"],coquetel:["Coquetel","Casual e confortável, à noite"],passeio:["Passeio","Conforto para o dia todo"],piscina:["Praia","Sol, água e descanso"],treino:["Treino","Movimento"]};
const PART={swim:"Biquíni",dress:"Vestido",bag:"Bolsa",acc:"Acessório",top:"Blusa",bottom:"Parte de baixo",shoe:"Calçado",watch:"Relógio",cap:"Boné",glass:"Óculos",sock:"Meias"};
const DAYS=[
 ["1112","Sex 11/12","Nublado · 19 a 28 °C","Voo e traslado · check-in 15h · saída 19h20 · coquetel 20h às 0h"],
 ["1212","Sáb 12/12","Pancadas e trovoadas · 19 a 27 °C","Saída 7h15 · treino 8h15 · boxes 10h15 · sprint 12h40 · endurance 15h · volta 18h50"],
 ["1312","Dom 13/12","Chuva · 18 a 27 °C","Saída 7h30 · boxes 9h15 · DJ 10h45 · corrida 12h15 · volta 16h50"],
 ["1412","Seg 14/12","Períodos de chuva · 18 a 25 °C","Café no hotel · traslado para o aeroporto"]];
const SLOT={d:"Dia",n:"Noite"};
const EXTRA=["Documento com foto (RG ou CNH)","Bilhete e dados do embarque","Comprovante e dados da hospedagem","Apólice e contatos do seguro-viagem","Capa de chuva leve","Protetor solar","Carregador do celular","Carregador portátil (power bank)","Tampão de ouvido","Cartões (evite dinheiro)","Medicamentos de uso pessoal","Higiene pessoal (cabe na mão)","Roupa íntima (4)","Meias cano baixo (4 pares)","Roupa de dormir"];
const L=(oc,ids)=>({oc,ids:ids.split(" ")});
const REC={
"1112-d":L("passeio","t_navy3 p_navy sh_black w_seiko cap_navy gl_moscot"),"1112-n":L("coquetel","t_henley p_jeans sh_beige w_brown"),
"1212-d":L("paddock","t_polo p_navy sh_black w_seiko cap_navy gl_moscot"),"1212-n":L("casual","t_off p_jeans sh_beige w_brown"),
"1312-d":L("paddock","t_olive p_black sh_black w_green cap_navy gl_moscot"),"1312-n":L("casual","t_wine p_jeans sh_beige w_brown"),
"1412-d":L("passeio","t_navy p_jeans sh_black w_seiko cap_navy gl_moscot")};
// pieces he takes regardless of the day looks
const TAKE="sweater t_polo t_henley t_olive t_navy3 t_off t_wine t_navy p_navy p_black p_jeans sh_black sh_beige w_seiko w_brown w_green cap_navy gl_moscot".split(" ");

// ---- Experiência Stock Car (SP, 11 a 14/12): peças liberadas + looks fixos ----
const TAG={
  // autódromo com chuva: nada de camurça, bege claro ou jeans
  paddock:"t_polo t_henley t_navy3 t_olive p_navy p_black sh_black w_seiko w_brown w_green cap_navy gl_moscot gl_grey",
  // coquetel casual à noite (Sky Terrace Hall)
  coquetel:"t_polo t_henley t_navy3 t_off p_navy p_black p_jeans sh_beige sh_black w_brown w_seiko w_green"
};
for(const[o,ids]of Object.entries(TAG))ids.split(" ").forEach(id=>{const i=BASE.find(x=>x.id===id);if(i&&!i.oc.includes(o))i.oc.push(o)});
const CURATED={
  paddock:[
    {key:"paddock-sab",ids:"t_polo p_navy sh_black w_seiko cap_navy gl_moscot"},
    {key:"paddock-dom",ids:"t_olive p_black sh_black w_green cap_navy gl_moscot"},
    {key:"paddock-henley",ids:"t_henley p_navy sh_black w_brown cap_navy gl_moscot"}
  ],
  coquetel:[
    {key:"coquetel-henley",ids:"t_henley p_jeans sh_beige w_brown"},
    {key:"coquetel-polo",ids:"t_polo p_navy sh_beige w_brown"},
    {key:"coquetel-marinho",ids:"t_navy3 p_black sh_black w_seiko"}
  ]
};
for(const[o,a]of Object.entries(CURATED))a.forEach(l=>l.oc=o);
const NOTES={
  "paddock-sab":"Sábado: previsão de pancadas e trovoadas (19 a 27 °C). Tênis preto Reserva aguenta chão molhado. Leve a capa de chuva leve na mochila.",
  "paddock-dom":"Domingo: chuva o dia todo (18 a 27 °C), com visita aos boxes de manhã. Calça preta disfarça respingos e seca rápido.",
  "paddock-henley":"Opção com gola padre: mais arrumada para o camarote e a visita aos boxes. Mesmo tênis preto e calça marinho.",
  "coquetel-henley":"Coquetel de 11/12 (20h à 0h, Sky Terrace Hall). O guia pede casual e confortável: gola padre, jeans clara e slip-on bege.",
  "coquetel-polo":"Opção mais esportiva: polo preta, calça marinho e slip-on bege. À noite e em ambiente fechado o slip-on é seguro.",
  "coquetel-marinho":"Plano B se chover na saída do hotel: tênis preto no lugar do slip-on."
};

// cópia original das ocasiões (o usuário pode renomear, remover e criar as dele)
const OC_BASE={...OC0},LOOK_BASE=JSON.parse(JSON.stringify(LOOK));
