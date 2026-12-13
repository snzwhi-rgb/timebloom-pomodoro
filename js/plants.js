/**
 * 蒔光番茄 — 隨機盲盒植物圖鑑與四階段 SVG 成長繪製引擎
 */
(function (global) {
  'use strict';

  const RARITY_META = {
    common: { label: '常見', className: 'rarity-common', weight: 60 },
    rare: { label: '稀有', className: 'rarity-rare', weight: 30 },
    legendary: { label: '夢幻', className: 'rarity-legendary', weight: 10 }
  };

  const PLANT_CATALOG = [
    // Common (6)
    {
      id: 'cherry-tomato',
      name: '紅玉小番茄',
      rarity: 'common',
      leafColor: '#5B8767',
      leafLight: '#7BA886',
      accentColor: '#D64F3C',
      story: '溫室裡最經典的陪伴，每顆飽滿紅玉都記著一段踏實的專注。'
    },
    {
      id: 'yellow-pear',
      name: '黃金梨番茄',
      rarity: 'common',
      leafColor: '#5C8A62',
      leafLight: '#80B185',
      accentColor: '#E8B339',
      story: '像陽光凝成的小水滴，帶著微甜果香替你的午後充電。'
    },
    {
      id: 'sweet-basil',
      name: '甜羅勒',
      rarity: 'common',
      leafColor: '#4E825B',
      leafLight: '#76AC82',
      accentColor: '#A7D1A9',
      story: '葉片圓潤油亮，輕輕一碰彷彿就能聞見清爽的義式香氣。'
    },
    {
      id: 'rosemary',
      name: '迷迭香',
      rarity: 'common',
      leafColor: '#5B7F73',
      leafLight: '#83A79B',
      accentColor: '#9FB7DC',
      story: '象徵記憶與清晰思緒，最適合陪你梳理複雜靈感。'
    },
    {
      id: 'chamomile',
      name: '洋甘菊',
      rarity: 'common',
      leafColor: '#6A926E',
      leafLight: '#90B893',
      accentColor: '#F5C451',
      story: '白瓣金蕊隨風輕搖，提醒你在努力之間也要溫柔呼吸。'
    },
    {
      id: 'mint-leaf',
      name: '胡椒薄荷',
      rarity: 'common',
      leafColor: '#478B74',
      leafLight: '#71B69E',
      accentColor: '#B5E4D3',
      story: '沁涼提神的翠綠小葉，替腦袋吹進一陣清透微風。'
    },

    // Rare (4)
    {
      id: 'heirloom-striped',
      name: '虎紋牛番茄',
      rarity: 'rare',
      leafColor: '#4F7A59',
      leafLight: '#73A27D',
      accentColor: '#C56A3A',
      story: '傳承古早品種，紅綠交織的虎斑紋路是耐心滋養的印記。'
    },
    {
      id: 'lavender',
      name: '法式薰衣草',
      rarity: 'rare',
      leafColor: '#678478',
      leafLight: '#8DA99D',
      accentColor: '#8B74BA',
      story: '纖細花穗染著暮色微紫，替專注時刻鋪上一層靜謐濾鏡。'
    },
    {
      id: 'strawberry-pot',
      name: '四季小草莓',
      rarity: 'rare',
      leafColor: '#51845C',
      leafLight: '#78AD83',
      accentColor: '#E0535E',
      story: '小白花與紅草莓同框綻放，是忙碌一天裡最甜的小確幸。'
    },
    {
      id: 'sunflower-mini',
      name: '迷你向日葵',
      rarity: 'rare',
      leafColor: '#5B885A',
      leafLight: '#82B07F',
      accentColor: '#F0AF32',
      story: '總是朝著光的方向抬起頭，把滿滿好心情照進書桌角落。'
    },

    // Legendary (2)
    {
      id: 'moonlight-tomato',
      name: '月光藍番茄',
      rarity: 'legendary',
      leafColor: '#4B746E',
      leafLight: '#739E97',
      accentColor: '#5958A6',
      story: '極為罕見的暮藍果實，只在心流格外沉靜的時刻悄悄熟成。'
    },
    {
      id: 'sakura-bonsai',
      name: '晨霧櫻花盆栽',
      rarity: 'legendary',
      leafColor: '#7B6353',
      leafLight: '#9C806D',
      accentColor: '#F2A9B8',
      story: '粉白花瓣如晨霧般輕柔盛開，溫室裡最夢幻的限定奇蹟。'
    }
  ];

  function getPlantById(id) {
    return PLANT_CATALOG.find((p) => p.id === id) || PLANT_CATALOG[0];
  }

  /**
   * 依稀有度權重抽出隨機盲盒植物
   */
  function rollMysteryPlant() {
    const roll = Math.random() * 100;
    let rarity = 'common';
    if (roll >= 90) {
      rarity = 'legendary';
    } else if (roll >= 60) {
      rarity = 'rare';
    }
    const pool = PLANT_CATALOG.filter((p) => p.rarity === rarity);
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return picked;
  }

  /**
   * 依專注進度 (0..1) 判斷成長階段
   */
  function getGrowthStage(progress, isStarted) {
    if (!isStarted) return 'idle';
    if (progress < 0.25) return 'seed';
    if (progress < 0.55) return 'sprout';
    if (progress < 0.85) return 'bud';
    return 'ripe';
  }

  function getStageWhisper(stage, mode) {
    if (mode === 'shortBreak') return '泡杯溫茶，讓眼睛與思緒稍作歇息';
    if (mode === 'longBreak') return '這輪太棒了！伸個懶腰享受長休息';
    switch (stage) {
      case 'idle':
        return '點下開始，種下一顆神秘盲盒種子';
      case 'seed':
        return '神秘種子已埋入溫土，正在靜靜蓄力…';
      case 'sprout':
        return '嫩芽破土而出！猜猜它會是什麼品種？';
      case 'bud':
        return '枝葉舒展、含苞待放，輪廓漸漸清晰了…';
      case 'ripe':
        return '即將熟成收成！再堅持一下下就開獎囉';
      default:
        return '';
    }
  }

  /**
   * 共用溫潤陶土盆底圖
   */
  function renderPotBase() {
    return `
      <ellipse cx="80" cy="147" rx="37" ry="6.5" fill="#000" opacity="0.09"/>
      <path d="M51 114 L57 143 C58 146 66 148 80 148 C94 148 102 146 103 143 L109 114 Z" fill="#C97C59"/>
      <path d="M51 114 L57 143 C58 145 63 147 71 147.6 L68 114 Z" fill="#D88E6C" opacity="0.55"/>
      <rect x="46" y="105" width="68" height="11" rx="5.5" fill="#D48663"/>
      <rect x="48" y="106.5" width="64" height="3.2" rx="1.6" fill="#E6A182" opacity="0.5"/>
      <ellipse cx="80" cy="107" rx="28" ry="4.5" fill="#6F513D"/>
    `;
  }

  /**
   * 繪製休息模式溫室茶杯
   */
  function renderBreakSVG(isLong) {
    const cupColor = isLong ? '#D9A441' : '#6A9478';
    const cupLight = isLong ? '#EBC16B' : '#8BB498';
    return `
      <svg viewBox="0 0 160 160" role="img" aria-label="休息溫茶">
        <ellipse cx="80" cy="141" rx="44" ry="8" fill="#000" opacity="0.08"/>
        <ellipse cx="80" cy="135" rx="42" ry="7" fill="#EAE0CE"/>
        <g class="sparkle-float">
          <path d="M68 72 C64 62 72 56 68 46" fill="none" stroke="${cupColor}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
          <path d="M81 69 C77 57 86 52 82 40" fill="none" stroke="${cupColor}" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
          <path d="M94 73 C90 64 97 58 94 49" fill="none" stroke="${cupColor}" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>
        </g>
        <path d="M107 95 C122 95 123 116 105 117" fill="none" stroke="${cupColor}" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M52 84 H108 L104 123 C103 131 94 136 80 136 C66 136 57 131 56 123 Z" fill="${cupColor}"/>
        <path d="M56 86 H68 L66 126 C61 124 58 121 57 116 Z" fill="${cupLight}" opacity="0.45"/>
        <ellipse cx="80" cy="84" rx="28" ry="5.5" fill="#EFE7D8"/>
        <ellipse cx="80" cy="85" rx="23" ry="3.8" fill="#B67C46"/>
        <path d="M77 109 C72 103 65 104 65 109 C65 114 75 117 77 119 C79 117 89 114 89 109 C89 104 82 103 77 109 Z" fill="#FFFDF8" opacity="0.32"/>
      </svg>
    `;
  }

  /**
   * 繪製不同品種成熟期 (ripe) 的植物主體
   */
  function renderRipePlantBody(plant) {
    const lc = plant.leafColor;
    const ll = plant.leafLight;
    const ac = plant.accentColor;

    switch (plant.id) {
      case 'cherry-tomato':
      case 'yellow-pear':
      case 'moonlight-tomato': {
        const isPear = plant.id === 'yellow-pear';
        const isMoon = plant.id === 'moonlight-tomato';
        const fruitA = isPear
          ? `<path d="M62 67 C59 73 56 76 56 81 C56 85 59 88 63 88 C67 88 70 85 70 81 C70 76 67 73 64 67 Z" fill="${ac}"/>`
          : `<circle cx="62" cy="79" r="9.5" fill="${ac}"/><circle cx="59" cy="75.5" r="2.6" fill="#fff" opacity="0.35"/>`;
        const fruitB = isPear
          ? `<path d="M97 59 C94 65 91 68 91 73 C91 77 94 80 98 80 C102 80 105 77 105 73 C105 68 102 65 99 59 Z" fill="${ac}"/>`
          : `<circle cx="97" cy="72" r="9.5" fill="${ac}"/><circle cx="94" cy="68.5" r="2.6" fill="#fff" opacity="0.35"/>`;
        const fruitC = isPear
          ? `<path d="M79 44 C76 50 74 53 74 57 C74 61 77 63 80 63 C83 63 86 61 86 57 C86 53 84 50 81 44 Z" fill="${ac}"/>`
          : `<circle cx="80" cy="54" r="8.5" fill="${ac}"/><circle cx="77.5" cy="51" r="2.2" fill="#fff" opacity="0.38"/>`;
        const aura = isMoon
          ? `<circle cx="80" cy="68" r="42" fill="#8583D6" opacity="0.16" class="sparkle-float"/>
             <circle cx="44" cy="48" r="2.4" fill="#E8D89B" class="sparkle-float"/>
             <circle cx="116" cy="54" r="2.2" fill="#E8D89B" class="sparkle-float"/>`
          : '';
        return `
          ${aura}
          <path d="M80 108 C80 86 78 65 81 42" fill="none" stroke="${lc}" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M80 84 C64 78 52 84 46 92 C58 95 70 93 80 84 Z" fill="${lc}"/>
          <path d="M80 78 C96 72 108 77 115 86 C103 89 91 87 80 78 Z" fill="${ll}"/>
          <path d="M80 61 C63 54 51 58 45 67 C58 70 70 69 80 61 Z" fill="${ll}"/>
          <path d="M80 57 C95 49 107 52 113 60 C102 64 90 64 80 57 Z" fill="${lc}"/>
          <path d="M80 43 C74 30 80 24 85 28 C88 33 85 40 80 43 Z" fill="${ll}"/>
          ${fruitA}
          ${fruitB}
          ${fruitC}
        `;
      }

      case 'heirloom-striped':
        return `
          <circle cx="80" cy="70" r="40" fill="#D9A441" opacity="0.1"/>
          <path d="M80 108 C80 86 80 66 80 48" fill="none" stroke="${lc}" stroke-width="5" stroke-linecap="round"/>
          <path d="M80 88 C60 80 46 86 41 96 C56 99 70 96 80 88 Z" fill="${lc}"/>
          <path d="M80 84 C100 76 113 82 119 92 C104 95 90 92 80 84 Z" fill="${ll}"/>
          <path d="M80 63 C63 51 49 55 46 66 C59 70 71 69 80 63 Z" fill="${ll}"/>
          <path d="M80 62 C97 50 111 54 114 65 C101 69 89 68 80 62 Z" fill="${lc}"/>
          <ellipse cx="80" cy="72" rx="18" ry="15" fill="${ac}"/>
          <path d="M72 58 C69 67 69 77 73 86" fill="none" stroke="#6F9A66" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>
          <path d="M80 57 C79 67 81 77 80 87" fill="none" stroke="#6F9A66" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>
          <path d="M88 58 C91 67 91 77 87 86" fill="none" stroke="#6F9A66" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>
          <path d="M80 58 C73 51 67 52 64 56 C70 59 75 60 80 58 Z" fill="${lc}"/>
          <path d="M80 58 C87 51 93 52 96 56 C90 59 85 60 80 58 Z" fill="${lc}"/>
        `;

      case 'sweet-basil':
      case 'mint-leaf': {
        const isMint = plant.id === 'mint-leaf';
        return `
          <path d="M80 108 L80 46" fill="none" stroke="${lc}" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M80 94 C57 88 45 72 53 62 C64 58 76 74 80 94 Z" fill="${lc}"/>
          <path d="M80 94 C103 88 115 72 107 62 C96 58 84 74 80 94 Z" fill="${ll}"/>
          <path d="M80 74 C58 68 48 52 57 42 C68 38 78 55 80 74 Z" fill="${ll}"/>
          <path d="M80 74 C102 68 112 52 103 42 C92 38 82 55 80 74 Z" fill="${lc}"/>
          <path d="M80 54 C69 40 72 25 80 23 C88 25 91 40 80 54 Z" fill="${ll}"/>
          ${isMint ? `<circle cx="56" cy="48" r="3" fill="${ac}" opacity="0.85"/><circle cx="104" cy="48" r="3" fill="${ac}" opacity="0.85"/>` : ''}
        `;
      }

      case 'rosemary':
        return `
          <path d="M80 108 C79 84 76 62 72 34" fill="none" stroke="#6E5A49" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M80 105 C83 84 89 65 96 42" fill="none" stroke="#6E5A49" stroke-width="3.4" stroke-linecap="round"/>
          <g stroke="${lc}" stroke-width="3.2" stroke-linecap="round">
            <line x1="77" y1="90" x2="62" y2="82"/><line x1="77" y1="86" x2="88" y2="78"/>
            <line x1="75" y1="74" x2="58" y2="65"/><line x1="75" y1="70" x2="87" y2="62"/>
            <line x1="74" y1="58" x2="57" y2="49"/><line x1="73" y1="53" x2="86" y2="45"/>
            <line x1="72" y1="43" x2="61" y2="33"/>
          </g>
          <g stroke="${ll}" stroke-width="3" stroke-linecap="round">
            <line x1="86" y1="84" x2="103" y2="78"/><line x1="89" y1="70" x2="107" y2="63"/>
            <line x1="92" y1="57" x2="109" y2="50"/><line x1="95" y1="46" x2="105" y2="36"/>
          </g>
          <circle cx="62" cy="48" r="3.4" fill="${ac}"/>
          <circle cx="84" cy="45" r="3.4" fill="${ac}"/>
          <circle cx="105" cy="51" r="3.4" fill="${ac}"/>
          <circle cx="71" cy="30" r="3.8" fill="${ac}"/>
        `;

      case 'chamomile':
        return `
          <path d="M80 108 C76 86 68 72 60 56" fill="none" stroke="${lc}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M80 108 C80 84 81 66 82 44" fill="none" stroke="${lc}" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M80 108 C86 88 94 74 103 60" fill="none" stroke="${lc}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M77 92 C63 87 53 91 49 98 C60 100 70 98 77 92 Z" fill="${ll}"/>
          <path d="M83 91 C97 86 107 90 111 97 C100 99 90 97 83 91 Z" fill="${lc}"/>
          ${renderDaisy(60, 54, 11, ac)}
          ${renderDaisy(82, 41, 13, ac)}
          ${renderDaisy(103, 58, 11, ac)}
        `;

      case 'lavender':
        return `
          <circle cx="80" cy="64" r="38" fill="${ac}" opacity="0.1"/>
          <path d="M80 108 C76 86 68 68 62 46" fill="none" stroke="${lc}" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M80 108 L80 34" fill="none" stroke="${lc}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M80 108 C84 86 92 68 98 46" fill="none" stroke="${lc}" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M78 96 C62 88 50 92 46 100 C59 101 70 100 78 96 Z" fill="${ll}"/>
          <path d="M82 96 C98 88 110 92 114 100 C101 101 90 100 82 96 Z" fill="${lc}"/>
          ${renderLavenderSpike(62, 46, -15, ac)}
          ${renderLavenderSpike(80, 34, 0, ac)}
          ${renderLavenderSpike(98, 46, 15, ac)}
        `;

      case 'strawberry-pot':
        return `
          <path d="M80 108 C75 88 64 78 56 76" fill="none" stroke="${lc}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M80 108 C80 86 80 68 80 54" fill="none" stroke="${lc}" stroke-width="4" stroke-linecap="round"/>
          <path d="M80 108 C86 88 96 78 104 74" fill="none" stroke="${lc}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M80 84 C61 72 47 76 44 88 C58 92 71 90 80 84 Z" fill="${lc}"/>
          <path d="M80 82 C99 70 113 74 116 86 C102 90 89 88 80 82 Z" fill="${ll}"/>
          <path d="M80 66 C66 52 67 38 80 35 C93 38 94 52 80 66 Z" fill="${ll}"/>
          <path d="M59 73 C53 73 50 79 53 86 C56 91 61 92 64 86 C67 79 65 73 59 73 Z" fill="${ac}"/>
          <path d="M101 72 C95 72 92 78 95 85 C98 90 103 91 106 85 C109 78 107 72 101 72 Z" fill="${ac}"/>
          <circle cx="57" cy="80" r="1.1" fill="#FDE5B6"/><circle cx="61" cy="83" r="1.1" fill="#FDE5B6"/>
          <circle cx="99" cy="79" r="1.1" fill="#FDE5B6"/><circle cx="103" cy="82" r="1.1" fill="#FDE5B6"/>
          ${renderDaisy(80, 56, 8, '#F4C64E')}
        `;

      case 'sunflower-mini':
        return `
          <circle cx="80" cy="52" r="34" fill="${ac}" opacity="0.14"/>
          <path d="M80 108 L80 56" fill="none" stroke="${lc}" stroke-width="5.2" stroke-linecap="round"/>
          <path d="M80 90 C60 80 48 84 44 94 C58 98 70 96 80 90 Z" fill="${lc}"/>
          <path d="M80 80 C100 70 112 74 116 84 C102 88 90 86 80 80 Z" fill="${ll}"/>
          <g transform="translate(80, 50)">
            ${Array.from({ length: 12 }, (_, i) =>
              `<ellipse cx="0" cy="-19" rx="5.2" ry="10.5" fill="${i % 2 === 0 ? ac : '#F8C94F'}" transform="rotate(${i * 30})"/>`
            ).join('')}
            <circle cx="0" cy="0" r="11.5" fill="#63402A"/>
            <circle cx="-3" cy="-2" r="1.5" fill="#8C5E3E"/><circle cx="3" cy="-3" r="1.5" fill="#8C5E3E"/>
            <circle cx="0" cy="3" r="1.5" fill="#8C5E3E"/><circle cx="4" cy="2" r="1.5" fill="#8C5E3E"/>
          </g>
        `;

      case 'sakura-bonsai':
        return `
          <circle cx="80" cy="56" r="44" fill="${ac}" opacity="0.16" class="sparkle-float"/>
          <path d="M80 108 C78 92 71 84 74 71 C77 60 88 57 90 46" fill="none" stroke="${lc}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M74 75 C64 69 57 65 53 58" fill="none" stroke="${lc}" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M84 62 C95 58 103 55 109 50" fill="none" stroke="${lc}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="56" cy="56" r="14" fill="${ac}"/>
          <circle cx="75" cy="44" r="16" fill="#F8C6D1"/>
          <circle cx="96" cy="46" r="15" fill="${ac}"/>
          <circle cx="107" cy="55" r="11" fill="#F8C6D1"/>
          <circle cx="67" cy="60" r="11" fill="#FDE0E7"/>
          <circle cx="87" cy="57" r="12" fill="#FDE0E7"/>
          <ellipse cx="44" cy="76" rx="3.4" ry="2" transform="rotate(-25 44 76)" fill="${ac}" class="sparkle-float"/>
          <ellipse cx="118" cy="72" rx="3.2" ry="1.8" transform="rotate(28 118 72)" fill="#F8C6D1" class="sparkle-float"/>
        `;

      default:
        return '';
    }
  }

  function renderDaisy(cx, cy, size, centerColor) {
    const petals = Array.from({ length: 8 }, (_, i) =>
      `<ellipse cx="0" cy="${-size * 0.72}" rx="${size * 0.28}" ry="${size * 0.54}" fill="#FFFDF9" stroke="#EAE1D0" stroke-width="0.6" transform="rotate(${i * 45})"/>`
    ).join('');
    return `<g transform="translate(${cx}, ${cy})">${petals}<circle cx="0" cy="0" r="${size * 0.38}" fill="${centerColor}"/></g>`;
  }

  function renderLavenderSpike(cx, cy, rot, color) {
    return `
      <g transform="translate(${cx}, ${cy}) rotate(${rot})">
        <ellipse cx="0" cy="0" rx="5.2" ry="7" fill="${color}"/>
        <ellipse cx="-3.5" cy="8" rx="4.6" ry="5.6" fill="${color}"/>
        <ellipse cx="3.5" cy="9" rx="4.6" ry="5.6" fill="#A089CC"/>
        <ellipse cx="-3.5" cy="17" rx="4.4" ry="5.2" fill="#A089CC"/>
        <ellipse cx="3.5" cy="18" rx="4.4" ry="5.2" fill="${color}"/>
        <ellipse cx="0" cy="-7" rx="3.8" ry="5" fill="#B5A0DB"/>
      </g>
    `;
  }

  /**
   * 繪製任意成長階段的完整盆栽 SVG
   */
  function renderPlantSVG(plantId, stage) {
    const plant = getPlantById(plantId);
    const lc = plant.leafColor;
    const ll = plant.leafLight;
    const ac = plant.accentColor;

    let canopy = '';

    if (stage === 'idle') {
      canopy = `
        <g class="sparkle-float">
          <ellipse cx="80" cy="95" rx="7.5" ry="10" transform="rotate(-18 80 95)" fill="#D9A441"/>
          <ellipse cx="78" cy="92" rx="2.2" ry="4" transform="rotate(-18 78 92)" fill="#F7E2AF" opacity="0.65"/>
          <text x="80" y="72" text-anchor="middle" font-size="16" font-weight="700" fill="#B69974">?</text>
        </g>
      `;
    } else if (stage === 'seed') {
      canopy = `
        <ellipse cx="80" cy="105" rx="12" ry="5.5" fill="#5D4230"/>
        <ellipse cx="80" cy="101" rx="6" ry="7.5" transform="rotate(-14 80 101)" fill="#D6A156"/>
        <g class="sparkle-float">
          <circle cx="62" cy="86" r="2.5" fill="#7FA88B"/>
          <circle cx="99" cy="82" r="2.2" fill="#D9A441"/>
          <path d="M80 78 L80 86 M76 82 L84 82" stroke="#C9933B" stroke-width="2" stroke-linecap="round"/>
        </g>
      `;
    } else if (stage === 'sprout') {
      canopy = `
        <g class="plant-sway">
          <path d="M80 107 C80 96 80 89 80 81" fill="none" stroke="${lc}" stroke-width="4" stroke-linecap="round"/>
          <path d="M80 85 C68 74 56 76 55 85 C64 90 73 90 80 85 Z" fill="${ll}"/>
          <path d="M80 84 C92 73 104 75 105 84 C96 89 87 89 80 84 Z" fill="${lc}"/>
          <circle cx="96" cy="68" r="2.3" fill="#D9A441" class="sparkle-float"/>
        </g>
      `;
    } else if (stage === 'bud') {
      canopy = `
        <g class="plant-sway">
          <path d="M80 108 C80 88 79 74 80 56" fill="none" stroke="${lc}" stroke-width="4.4" stroke-linecap="round"/>
          <path d="M80 90 C64 81 52 85 48 93 C60 96 71 94 80 90 Z" fill="${lc}"/>
          <path d="M80 86 C96 77 108 81 112 89 C100 92 89 90 80 86 Z" fill="${ll}"/>
          <path d="M80 71 C66 62 56 65 54 73 C64 76 73 75 80 71 Z" fill="${ll}"/>
          <path d="M80 68 C94 59 104 62 106 70 C96 73 87 72 80 68 Z" fill="${lc}"/>
          <path d="M80 57 C74 49 76 41 80 39 C84 41 86 49 80 57 Z" fill="${ac}"/>
          <path d="M74 54 C76 58 84 58 86 54" fill="none" stroke="${lc}" stroke-width="2.5" stroke-linecap="round"/>
        </g>
      `;
    } else {
      canopy = `<g class="plant-sway">${renderRipePlantBody(plant)}</g>`;
    }

    return `
      <svg viewBox="0 0 160 160" role="img" aria-label="${stage === 'ripe' ? plant.name : '成長中的盲盒植物'}">
        ${renderPotBase()}
        ${canopy}
      </svg>
    `;
  }

  global.TimeBloom = global.TimeBloom || {};
  global.TimeBloom.Plants = {
    RARITY_META,
    PLANT_CATALOG,
    getPlantById,
    rollMysteryPlant,
    getGrowthStage,
    getStageWhisper,
    renderPlantSVG,
    renderBreakSVG
  };
})(window);
