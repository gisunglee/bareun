/* RAG가 답을 만드는 순서 — 체험용 축소판
 * 1) 질문 이해: 질문에 실제로 있는 표현만 조건으로 뽑고, 검색어를 넓힐 확장어를 붙입니다.
 * 2) 자료 검색: 관광지 문서를 한글 2글자 단위(바이그램)로 나눠 BM25 점수를 실제로 계산합니다.
 * 3) 근거 기반 추천: 검색된 자료만 써서 정해진 틀로 문장과 일정을 만듭니다.
 * 실제 서비스에서는 임베딩 검색과 LLM이 2)와 3)을 맡습니다.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. 관광지 자료 — 지형·성격 수준의 설명만 (운영시간·요금·예약 같은 바뀌는 정보 없음)
  // ---------------------------------------------------------------
  var DOCS = [
    { name: '해운대 해수욕장', region: '부산', area: '영남 남부', tags: ['바다', '가족', '도시', '야경', '음식'], desc: '도심과 맞닿은 넓은 백사장. 해수욕과 해변 산책을 즐기고 주변에서 먹거리를 찾기 쉽습니다.', tip: '해변 산책 후 근처에서 해산물로 식사' },
    { name: '감천문화마을', region: '부산', area: '영남 남부', tags: ['도시', '사진', '산책', '예술', '연인'], desc: '산비탈을 따라 알록달록한 집과 골목 벽화가 이어지는 마을입니다.', tip: '골목을 따라 전망 좋은 곳까지 천천히 걷기' },
    { name: '자갈치시장', region: '부산', area: '영남 남부', tags: ['음식', '시장', '바다'], desc: '바다를 마주한 수산시장. 회와 해산물 요리를 바로 맛볼 수 있습니다.', tip: '시장을 둘러보며 해산물 고르기' },
    { name: '경포해변·안목 커피거리', region: '강릉', area: '강원', tags: ['바다', '카페', '힐링', '가족', '연인'], desc: '맑은 동해와 솔숲, 바다를 보며 커피를 마시는 카페 거리가 이어집니다.', tip: '바다가 보이는 카페에서 쉬어 가기' },
    { name: '설악산 국립공원', region: '속초', area: '강원', tags: ['등산', '단풍', '자연'], desc: '기암괴석과 계곡이 어우러진 명산. 가을 단풍이 특히 아름답습니다.', tip: '체력에 맞는 탐방로를 골라 단풍 보기' },
    { name: '속초 관광수산시장', region: '속초', area: '강원', tags: ['음식', '시장', '바다'], desc: '다양한 길거리 먹거리와 해산물로 이름난 시장입니다.', tip: '시장 먹거리를 사서 바닷가에서 먹기' },
    { name: '성산일출봉', region: '제주', area: '제주', tags: ['자연', '바다', '일출', '등산'], desc: '바다 위로 솟은 분화구. 정상에서 보는 일출로 유명한 유네스코 세계자연유산입니다.', tip: '분화구 정상에 올라 바다 풍경 보기' },
    { name: '협재해변', region: '제주', area: '제주', tags: ['바다', '가족', '힐링'], desc: '에메랄드빛 얕은 바다와 하얀 모래. 아이와 함께 물놀이하기 좋습니다.', tip: '물이 얕은 곳에서 아이와 물놀이' },
    { name: '함덕해변', region: '제주', area: '제주', tags: ['바다', '가족', '산책'], desc: '얕고 맑은 바다와 넓은 모래사장. 해변 옆 작은 언덕길을 따라 산책하기 좋습니다.', tip: '얕은 물가에서 놀고 해변 언덕길 걷기' },
    { name: '우도', region: '제주', area: '제주', tags: ['섬', '바다', '자연', '사진'], desc: '배를 타고 들어가는 작은 섬. 해안을 따라 하얀 모래 해변과 들판 풍경이 이어집니다.', tip: '배로 들어가 해안 길을 따라 한 바퀴 둘러보기' },
    { name: '사려니숲길', region: '제주', area: '제주', tags: ['숲', '힐링', '산책', '자연', '혼자'], desc: '삼나무가 빽빽한 숲길. 조용히 걷기 좋은 길입니다.', tip: '편한 신발로 천천히 걷기' },
    { name: '전주 한옥마을', region: '전주', area: '전북', tags: ['전통', '한옥', '음식', '시장'], desc: '한옥이 모여 있는 마을. 비빔밥과 길거리 음식, 가까운 전통시장을 함께 즐길 수 있습니다.', tip: '한옥 골목을 걷고 근처 전통시장 들르기' },
    { name: '전주 경기전', region: '전주', area: '전북', tags: ['역사', '전통', '한옥'], desc: '조선 태조의 어진을 모신 곳. 한옥마을 안에 있어 마을과 함께 둘러보기 좋습니다.', tip: '대나무 숲길과 전각을 천천히 둘러보기' },
    { name: '담양 죽녹원', region: '담양', area: '광주·담양', tags: ['숲', '힐링', '산책', '혼자'], desc: '울창한 대나무 숲 산책길. 바람 소리를 들으며 조용히 걷기 좋습니다.', tip: '대숲 길을 따라 천천히 걷기' },
    { name: '순천만 습지', region: '순천', area: '전남 동부', tags: ['자연', '생태', '단풍', '산책', '가족'], desc: '갈대밭과 갯벌이 펼쳐진 생태 습지. 가을 갈대와 노을이 아름답습니다.', tip: '전망대에 올라 갈대밭과 갯벌 내려다보기' },
    { name: '여수 밤바다·돌산공원', region: '여수', area: '전남 동부', tags: ['바다', '야경', '음식', '연인'], desc: '다리와 바다가 어우러진 야경이 아름다운 항구 도시입니다.', tip: '바닷가를 따라 걸으며 항구 풍경 보기' },
    { name: '보성 녹차밭', region: '보성', area: '전남 동부', tags: ['힐링', '자연', '사진', '혼자'], desc: '구릉을 따라 펼쳐진 초록 차밭. 사진 명소로도 사랑받습니다.', tip: '차밭 사이 길을 따라 언덕 오르기' },
    { name: '경주 불국사·대릉원', region: '경주', area: '영남 동부', tags: ['역사', '전통', '가족', '산책', '봄꽃', '혼자'], desc: '신라의 유적이 모인 도시. 불국사와 고분이 모인 대릉원이 있고, 봄에는 벚꽃길이 아름답습니다.', tip: '유적지 사이를 걸으며 천천히 둘러보기' },
    { name: '안동 하회마을', region: '안동', area: '영남 동부', tags: ['전통', '한옥', '역사'], desc: '강이 마을을 휘감아 흐르는 전통 마을. 유네스코 세계유산입니다.', tip: '강 건너 높은 곳에서 마을 전경 보기' },
    { name: '통영 동피랑 마을', region: '통영', area: '영남 남부', tags: ['바다', '섬', '사진', '음식'], desc: '언덕 위 벽화 골목에서 항구와 다도해 풍경이 내려다보입니다.', tip: '벽화 골목을 걷고 항구 근처에서 식사' },
    { name: '경복궁·북촌 한옥마을', region: '서울', area: '수도권', tags: ['역사', '전통', '한옥', '도시'], desc: '조선의 궁궐과 그 옆 골목에 한옥이 모인 북촌. 도심에서 전통을 만납니다.', tip: '궁궐을 둘러본 뒤 북촌 골목 산책' },
    { name: '국립중앙박물관', region: '서울', area: '수도권', tags: ['실내', '역사', '가족'], desc: '우리 역사와 문화재를 한곳에서 보는 박물관. 어린이박물관이 있어 비 오는 날 가족 나들이로 좋습니다.', tip: '아이와 어린이박물관부터 둘러보기' },
    { name: '코엑스 별마당 도서관·아쿠아리움', region: '서울', area: '수도권', tags: ['실내', '가족', '도시'], desc: '큰 서가가 있는 도서관과 아쿠아리움을 한 건물에서 즐길 수 있습니다.', tip: '아쿠아리움 관람 후 도서관 둘러보기' },
    { name: '국립현대미술관 서울관', region: '서울', area: '수도권', tags: ['실내', '예술', '도시', '혼자'], desc: '궁궐과 한옥 골목 사이에 자리한 현대미술관. 비 오는 날 천천히 전시를 보기 좋습니다.', tip: '전시를 보고 근처 골목 카페에서 쉬기' },
    { name: '동대문디자인플라자', region: '서울', area: '수도권', tags: ['실내', '예술', '도시', '야경'], desc: '곡선 건축이 눈에 띄는 디자인 전시 공간. 전시장과 실내 산책로가 이어집니다.', tip: '실내 전시를 보고 건물 주변 둘러보기' },
    { name: '가평 남이섬', region: '가평', area: '수도권', tags: ['섬', '가족', '단풍', '산책', '연인'], desc: '배를 타고 들어가는 강 위의 섬. 나무가 늘어선 길과 가을 단풍이 유명합니다.', tip: '나무 길을 따라 섬 한 바퀴 걷기' },
    { name: '오대산 국립공원', region: '평창', area: '강원', tags: ['등산', '단풍', '숲', '자연', '힐링'], desc: '전나무 숲길과 계곡이 이어지는 산. 가을 단풍과 숲길 산책이 좋습니다.', tip: '전나무 숲길을 따라 천천히 걷기' },
    { name: '진해 여좌천', region: '창원', area: '영남 남부', tags: ['봄꽃', '산책', '사진', '연인'], desc: '하천을 따라 벚나무가 늘어선 길. 봄 벚꽃 철에 특히 아름답습니다.', tip: '벚나무 길을 따라 천천히 걷기' },
    { name: '내장산 국립공원', region: '정읍', area: '전북', tags: ['등산', '단풍', '자연'], desc: '이름난 단풍 명소. 단풍 터널과 산사 일대가 아름답습니다.', tip: '단풍 터널을 따라 산사까지 걷기' },
    { name: '단양 도담삼봉', region: '단양', area: '충청', tags: ['체험', '자연', '강'], desc: '남한강 위 세 봉우리. 하늘에서 내려다보는 패러글라이딩 체험으로도 알려져 있습니다.', tip: '날씨 좋은 날 강변 풍경과 체험 즐기기' },
    { name: '국립아시아문화전당', region: '광주', area: '광주·담양', tags: ['실내', '예술', '도시'], desc: '전시와 공연이 열리는 복합 문화 공간. 비 오는 날 둘러보기 좋습니다.', tip: '진행 중인 전시를 먼저 확인하고 방문' }
  ];

  // ---------------------------------------------------------------
  // 2. 질문 이해용 사전: 질문 속 표현 → 조건(확장어)
  // ---------------------------------------------------------------
  var LEXICON = [
    { tag: '가족', group: '동반', words: ['아이', '아기', '애들', '가족', '부모님', '어린이', '키즈'] },
    { tag: '연인', group: '동반', words: ['데이트', '연인', '커플', '여자친구', '남자친구', '애인'] },
    { tag: '혼자', group: '동반', words: ['혼자', '혼행', '나홀로', '홀로'] },
    { tag: '바다', group: '테마', words: ['바다', '해변', '해수욕', '바닷가', '파도', '해안'] },
    { tag: '음식', group: '테마', words: ['맛집', '먹', '음식', '맛있', '먹거리', '해산물', '횟집', '생선회'] },
    { tag: '시장', group: '테마', words: ['시장'] },
    { tag: '전통', group: '테마', words: ['전통', '고즈넉'] },
    { tag: '한옥', group: '테마', words: ['한옥'] },
    { tag: '역사', group: '테마', words: ['역사', '유적', '문화유산', '궁궐', '신라', '조선'] },
    { tag: '단풍', group: '테마', words: ['단풍', '가을', '갈대'] },
    { tag: '등산', group: '테마', words: ['등산', '트레킹', '산행', '명산', '국립공원'] },
    { tag: '봄꽃', group: '테마', words: ['벚꽃', '봄꽃', '꽃구경', '꽃놀이'] },
    { tag: '실내', group: '테마', words: ['실내', '비 오는', '비오는', '비가', '박물관', '전시', '미술관'] },
    { tag: '힐링', group: '분위기', words: ['힐링', '조용', '한적', '휴식', '여유', '느긋'] },
    { tag: '산책', group: '분위기', words: ['산책', '걷기', '걷고', '걸으'] },
    { tag: '숲', group: '테마', words: ['숲', '대나무', '삼나무'] },
    { tag: '야경', group: '테마', words: ['야경', '밤바다', '노을', '일몰'] },
    { tag: '카페', group: '테마', words: ['카페', '커피'] },
    { tag: '자연', group: '테마', words: ['자연', '생태', '경치', '풍경'] },
    { tag: '체험', group: '테마', words: ['체험', '액티비티', '패러', '레포츠'] },
    { tag: '사진', group: '테마', words: ['사진', '인생샷', '포토'] },
    { tag: '일출', group: '테마', words: ['일출', '해돋이'] },
    { tag: '예술', group: '테마', words: ['예술', '벽화', '공연'] }
  ];

  // 지역 표현: 도시 이름은 자료의 도시와, 넓은 이름은 권역과 맞춰 봅니다.
  var REGION_TERMS = [
    { words: ['전라', '호남'], areas: ['전북', '전남 동부', '광주·담양'] },
    { words: ['전남'], areas: ['전남 동부', '광주·담양'] },
    { words: ['전북'], areas: ['전북'] },
    { words: ['경상', '영남'], areas: ['영남 남부', '영남 동부'] },
    { words: ['경북'], areas: ['영남 동부'] },
    { words: ['경남'], areas: ['영남 남부'] },
    { words: ['남해'], areas: ['영남 남부', '전남 동부'] },
    { words: ['강원'], areas: ['강원'] },
    { words: ['충청', '충북'], areas: ['충청'] },
    { words: ['수도권'], areas: ['수도권'] },
    { words: ['경기'], cities: ['가평'] },
    { words: ['진해'], cities: ['창원'] }
  ];
  ['서울', '부산', '제주', '강릉', '속초', '평창', '전주', '경주', '안동', '여수', '순천', '담양', '보성', '통영', '창원', '가평', '정읍', '단양', '광주']
    .forEach(function (c) { REGION_TERMS.push({ words: [c], cities: [c] }); });

  // 다른 뜻의 단어 안에 들어 있는 표현(아이스크림의 '아이', 경기전의 '경기')은 조건으로 보지 않음
  var FALSE_HITS = ['아이스', '아이디', '아이돌', '아이템', '아이폰', '아이패드', '먹구름', '경기전'];

  // 질문·문서에 흔한 어미/조사 조각은 검색어에서 뺌
  var STOP = { '니다': 1, '합니': 1, '습니': 1, '있습': 1, '입니': 1, '으로': 1, '에서': 1, '하고': 1, '여행': 1, '싶어': 1, '싶다': 1, '추천': 1, '하는': 1, '이어': 1, '집니': 1, '좋습': 1, '좋은': 1, '함께': 1, '가고': 1, '보고': 1, '있는': 1, '어요': 1, '해요': 1, '주세': 1, '세요': 1, '려고': 1, '는데': 1, '거리': 1, '코스': 1, '가볼': 1, '볼만': 1, '만한': 1, '곳을': 1, '곳이': 1, '데려': 1, '가기': 1, '좋을': 1, '알려': 1, '이번': 1, '주말': 1 };
  var STOP1 = { '곳': 1, '좀': 1, '더': 1, '꼭': 1, '날': 1 };

  // ---------------------------------------------------------------
  // 3. BM25 (바이그램)
  // ---------------------------------------------------------------
  function tokenize(text) {
    var words = String(text).toLowerCase().replace(/[^0-9a-z가-힣\s]/g, ' ').split(/\s+/);
    var tokens = [];
    words.forEach(function (w) {
      if (!w) return;
      if (w.length === 1) { if (!STOP1[w]) tokens.push(w); return; }
      for (var i = 0; i < w.length - 1; i++) {
        var bg = w.substr(i, 2);
        if (!STOP[bg]) tokens.push(bg);
      }
    });
    return tokens;
  }

  var K1 = 1.2, B = 0.75;
  var INDEX = (function build() {
    var docs = DOCS.map(function (d) {
      // 태그는 문서의 성격을 요약하므로 두 번 넣어 비중을 높임
      // '경상도', '남해'처럼 넓은 지역 이름으로 물어도 찾도록 해당 지역 표현도 함께 넣음
      var aliases = REGION_TERMS.filter(function (t) { return termHas(t, d); }).map(function (t) { return t.words.join(' '); });
      var text = [d.name, d.region, d.area, aliases.join(' '), d.desc, d.tags.join(' '), d.tags.join(' ')].join(' ');
      var tf = {}, toks = tokenize(text);
      toks.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
      return { tf: tf, len: toks.length };
    });
    var df = {}, total = 0;
    docs.forEach(function (d) { total += d.len; Object.keys(d.tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; }); });
    return { docs: docs, df: df, avgdl: total / docs.length, N: docs.length };
  })();

  function bm25(queryTokens) {
    var uniq = {};
    queryTokens.forEach(function (t) { uniq[t] = (uniq[t] || 0) + 1; });
    return INDEX.docs.map(function (d, i) {
      var s = 0;
      Object.keys(uniq).forEach(function (t) {
        var f = d.tf[t];
        if (!f) return;
        var n = INDEX.df[t];
        var idf = Math.log(1 + (INDEX.N - n + 0.5) / (n + 0.5));
        s += idf * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.len / INDEX.avgdl)) * uniq[t];
      });
      return { doc: DOCS[i], score: s };
    });
  }

  // ---------------------------------------------------------------
  // 4. 단계별 처리
  // ---------------------------------------------------------------
  // 질문 속에서 표현이 들어 있는 어절을 그대로 보여 줌('먹' → '먹는')
  function wordAt(q, idx, key) {
    var start = q.lastIndexOf(' ', idx) + 1, end = q.indexOf(' ', idx);
    var w = q.slice(start, end === -1 ? q.length : end);
    var bare = w.replace(/(이랑|하고|에서|으로|와|과|랑|로|에|의|은|는|이|가|을|를)$/, '');
    return bare.length >= 2 && bare.indexOf(key) !== -1 ? bare : w;
  }

  function understand(query) {
    var q = query.replace(/\s+/g, ' ').trim();
    var m = q;
    FALSE_HITS.forEach(function (w) { m = m.split(w).join(new Array(w.length + 1).join(' ')); });
    var conds = [], expand = [];
    LEXICON.forEach(function (entry) {
      for (var i = 0; i < entry.words.length; i++) {
        var at = m.indexOf(entry.words[i]);
        if (at !== -1) {
          conds.push({ group: entry.group, word: wordAt(q, at, entry.words[i]), tag: entry.tag });
          if (expand.indexOf(entry.tag) === -1) expand.push(entry.tag);
          break;
        }
      }
    });
    var inc = [], exc = [];
    REGION_TERMS.forEach(function (t) {
      for (var i = 0; i < t.words.length; i++) {
        var at = m.indexOf(t.words[i]);
        if (at === -1) continue;
        var hit = { word: wordAt(q, at, t.words[i]), term: t };
        var after = m.slice(at + t.words[i].length, at + t.words[i].length + 8);
        (/^\S*\s*(말고|빼고|제외)/.test(after) ? exc : inc).push(hit);
        break;
      }
    });
    return { query: q, conds: conds, expand: expand, regions: { inc: inc, exc: exc } };
  }

  var MIN_SCORE = 2.0;

  function termHas(t, doc) {
    return (t.cities && t.cities.indexOf(doc.region) !== -1) || (t.areas && t.areas.indexOf(doc.area) !== -1);
  }

  function inRegion(doc, r) {
    for (var i = 0; i < r.exc.length; i++) if (termHas(r.exc[i].term, doc)) return false;
    if (!r.inc.length) return true;
    for (var j = 0; j < r.inc.length; j++) if (termHas(r.inc[j].term, doc)) return true;
    return false;
  }

  function hasRegion(u) { return u.regions.inc.length + u.regions.exc.length > 0; }

  function regionText(r) {
    var t = r.inc.map(function (h) { return h.word; }).join(', ');
    if (r.exc.length) t += (t ? ' · ' : '') + r.exc.map(function (h) { return h.word; }).join(', ') + ' 제외';
    return t;
  }

  function hasTag(doc, tags) {
    for (var i = 0; i < tags.length; i++) if (doc.tags.indexOf(tags[i]) !== -1) return true;
    return false;
  }

  // BM25로 순위를 매기고, 질문에서 뽑은 조건(테마·지역)으로 거릅니다(메타데이터 필터).
  function retrieve(u) {
    var tokens = tokenize(u.query).concat(tokenize(u.expand.join(' ')));
    var all = bm25(tokens).sort(function (a, b) { return b.score - a.score; });
    var cands = all.filter(function (r) { return r.score > 0; });
    var filters = [];
    if (u.expand.length) { cands = cands.filter(function (r) { return hasTag(r.doc, u.expand); }); filters.push('테마'); }
    var regionOnly = hasRegion(u) && !u.expand.length;
    // 지역만 물은 질문('경상도 여행')은 점수와 상관없이 그 지역 자료를 후보로 둠
    if (regionOnly) cands = all.slice();
    if (hasRegion(u)) { cands = cands.filter(function (r) { return inRegion(r.doc, u.regions); }); filters.push('지역'); }
    var top = cands.slice(0, 4);
    if (!top.length || (!regionOnly && top[0].score < MIN_SCORE)) return { top: [], cands: [], filters: filters };
    return { top: top, cands: cands, filters: filters };
  }

  // 1위 자료가 있는 권역에서, 질문 조건을 통과한 자료로만 일정을 짭니다.
  function planItinerary(u, res) {
    var area = res.top[0].doc.area;
    var picks = res.cands.filter(function (r) { return r.doc.area === area; }).slice(0, 4).map(function (r) { return r.doc; });
    // 같은 도시 자료를 붙여 두어 하루 동선이 오가지 않게 함
    var groups = [];
    picks.forEach(function (d) {
      var g = groups.filter(function (x) { return x.region === d.region; })[0];
      if (g) g.docs.push(d); else groups.push({ region: d.region, docs: [d] });
    });
    // 도시별로 두 곳씩 하루를 만들고, 혼자 남은 곳끼리 하루로 묶음(1위 자료의 도시가 첫날)
    var chunks = [], single = null;
    groups.forEach(function (g) {
      for (var k = 0; k < g.docs.length; k += 2) {
        var c = g.docs.slice(k, k + 2);
        if (c.length === 2) chunks.push(c);
        else if (single) { single.push(c[0]); single = null; }
        else { single = c; chunks.push(c); }
      }
    });
    var night = u.expand.indexOf('야경') !== -1;
    var days = [];
    for (var d = 0; d < chunks.length; d++) {
      var pair = chunks[d];
      if (night) pair.sort(function (x, y) { return (x.tags.indexOf('야경') !== -1) - (y.tags.indexOf('야경') !== -1); });
      days.push({ label: (d + 1) + '일차', items: pair.map(function (doc, i) {
        return { slot: night && doc.tags.indexOf('야경') !== -1 ? '저녁' : ['오전', '오후'][i], doc: doc };
      }) });
    }
    days.area = area;
    return days;
  }

  function areaName(a) { return /권$/.test(a) ? a : a + ' 권역'; }

  function sourceIndex(top, doc) {
    for (var i = 0; i < top.length; i++) if (top[i].doc === doc) return i + 1;
    return 0;
  }

  function josa(word, a, b) {
    var code = word.charCodeAt(word.length - 1) - 0xac00;
    if (code < 0 || code > 11171) return a;
    return code % 28 ? a : b; // 받침 있으면 a, 없으면 b
  }

  var WITH = { '가족': '가족과 함께라면 ', '연인': '연인과 함께라면 ', '혼자': '혼자 떠난다면 ' };

  function compose(u, res, days) {
    var top = res.top, first = top[0].doc, near = null, other = null;
    top.slice(1).forEach(function (r, i) {
      if (r.doc.area === first.area) { if (!near) near = { doc: r.doc, n: i + 2 }; }
      else if (!other) other = { doc: r.doc, n: i + 2 };
    });
    var withTag = u.conds.filter(function (c) { return c.group === '동반'; }).map(function (c) { return c.tag; })[0];
    var themes = u.expand.filter(function (t) { return !WITH[t]; }).slice(0, 3);
    var lead = (withTag ? WITH[withTag] : '') + (themes.length ? '\u2018' + themes.join(', ') + '\u2019 조건에 ' : '');
    if (!lead && hasRegion(u)) lead = '\u2018' + regionText(u.regions) + '\u2019에서 ';
    var html = lead + '가장 잘 맞는 자료는 <strong>' + esc(first.name) + '</strong>입니다<sup>[1]</sup>. ' + esc(first.desc);
    var plan = esc(first.name) + josa(first.name, '이', '가') + ' 있는 ' + esc(areaName(days.area)) + '에서 ' + (days.length > 1 ? '1박 2일' : '당일') + ' 일정을 짰습니다.';
    var nearTxt = near ? '<strong>' + esc(near.doc.name) + '</strong><sup>[' + near.n + ']</sup>' : '';
    var otherTxt = other ? '<strong>' + esc(other.doc.name) + '</strong><sup>[' + other.n + ']</sup>' : '';
    if (near && other && other.n < near.n) {
      // 출처 번호가 [2] → [3] 순서로 읽히도록 다른 지역을 먼저 언급
      html += ' 다른 지역으로는 ' + otherTxt + '도 있지만, 같은 권역의 ' + nearTxt + josa(near.doc.name, '과', '와') + ' 묶어 ' + plan;
    } else {
      if (near) html += ' 같은 권역의 ' + nearTxt + '도 함께 들르기 좋습니다.';
      html += ' ' + plan;
      if (other) html += ' 다른 지역으로는 ' + otherTxt + '도 있습니다.';
    }
    return html;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  }

  // 시험용(브라우저 밖)
  if (typeof window !== 'undefined') window.__ragDemo = { understand: understand, retrieve: retrieve, planItinerary: planItinerary, compose: compose, DOCS: DOCS };

  // ---------------------------------------------------------------
  // 5. 화면
  // ---------------------------------------------------------------
  function init() {
    var root = document.getElementById('rag-demo');
    if (!root) return;
    var form = root.querySelector('.rag-form');
    var input = root.querySelector('.rag-input');
    var chips = root.querySelectorAll('.rag-chip');
    var out = root.querySelector('.rag-output');
    var steps = root.querySelectorAll('.rag-step');
    var status = root.querySelector('[data-rag-status]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timers = [];

    function setStep(n) {
      steps.forEach(function (el, i) {
        el.classList.toggle('is-done', i < n);
        el.classList.toggle('is-active', i === n);
      });
    }

    function say(text, silent) { if (status && !silent) status.textContent = text; }

    function run(query, silent) {
      timers.forEach(clearTimeout); timers = [];
      query = (query || '').trim();
      if (!query) { input.focus(); return; }
      chips.forEach(function (c) { c.classList.toggle('is-selected', c.getAttribute('data-q') === query); });

      var u = understand(query);
      var res = retrieve(u);
      out.classList.add('is-visible');

      if (!res.top.length) {
        setStep(-1);
        say('이 질문에 맞는 자료를 찾지 못했습니다.', silent);
        out.innerHTML = '<div class="rag-empty"><strong>이 질문에 맞는 자료를 찾지 못했습니다.</strong>' +
          '<p>' + (u.regions.inc.length && u.expand.length ? esc(regionText(u.regions)) + ' 자료 중에는 \u2018' + esc(u.expand.join(', ')) + '\u2019 조건에 맞는 곳이 없습니다. ' : '') +
          '이 체험판은 관광지 ' + DOCS.length + '곳의 자료만 알고 있습니다. 위의 예시 문장으로 시도해 보세요. 실제 서비스는 훨씬 많은 자료와 LLM으로 같은 과정을 거칩니다.</p></div>';
        return;
      }

      var days = planItinerary(u, res);
      say('자료 ' + res.top.length + '건을 찾아 ' + (days.length > 1 ? '1박 2일' : '당일') + ' 일정을 만들었습니다. 1위는 ' + res.top[0].doc.name + '입니다.', silent);
      var maxScore = res.top[0].score;

      var condHtml = u.conds.map(function (c) {
        return '<span class="rag-tag"><em>' + esc(c.group) + '</em>' + esc(c.word) + (c.word !== c.tag ? ' <i aria-hidden="true">→</i> ' + esc(c.tag) : '') + '</span>';
      }).join('') +
        '<span class="rag-tag"><em>지역</em>' + (hasRegion(u) ? esc(regionText(u.regions)) : '상관없음') + '</span>';
      var expandHtml = u.expand.length ? '<p class="rag-sub">검색어 확장: ' + u.expand.map(esc).join(', ') + '</p>' : '<p class="rag-sub">질문 문장 그대로 검색합니다.</p>';

      var docsHtml = res.top.map(function (r, i) {
        var pct = Math.max(6, Math.round(r.score / maxScore * 100));
        return '<li class="rag-doc">' +
          '<span class="rag-doc-no">[' + (i + 1) + ']</span>' +
          '<div class="rag-doc-body"><div class="rag-doc-head"><strong>' + esc(r.doc.name) + '</strong><span class="rag-doc-region">' + esc(r.doc.region) + '</span></div>' +
          '<p>' + esc(r.doc.desc) + '</p></div>' +
          '<div class="rag-score"><span class="rag-bar" aria-hidden="true"><i style="--w:' + pct + '%"></i></span><b aria-label="관련도 점수 ' + r.score.toFixed(1) + '">' + r.score.toFixed(1) + '</b></div>' +
          '</li>';
      }).join('');

      var planHtml = days.map(function (day) {
        return '<div class="rag-day"><h5>' + day.label + '</h5><ul>' + day.items.map(function (it) {
          var src = sourceIndex(res.top, it.doc);
          return '<li><span class="rag-slot">' + it.slot + '</span><div><strong>' + esc(it.doc.name) + '</strong>' +
            (src ? '<sup>[' + src + ']</sup>' : '<span class="rag-extra">보충</span>') + '<p>' + esc(it.doc.tip) + '</p></div></li>';
        }).join('') + '</ul></div>';
      }).join('');
      var hasExtra = /rag-extra/.test(planHtml);

      out.innerHTML =
        '<section class="rag-block"><h4><span>1</span>질문 이해</h4><div class="rag-tags">' + condHtml + '</div>' + expandHtml + '</section>' +
        '<section class="rag-block"><h4><span>2</span>자료 검색<small>관광지 자료 ' + DOCS.length + '건 · BM25 관련도' + (res.filters.length ? ' + ' + res.filters.join('·') + ' 조건 필터' : '') + ' · 상위 ' + res.top.length + '건</small></h4><ol class="rag-docs">' + docsHtml + '</ol></section>' +
        '<section class="rag-block"><h4><span>3</span>근거 기반 추천</h4><p class="rag-answer">' + compose(u, res, days) + '</p><div class="rag-plan">' + planHtml + '</div>' +
        (hasExtra ? '<p class="rag-sub">\u2018보충\u2019은 상위 4건 밖이지만 같은 권역에서 질문 조건에 맞는 곳입니다.</p>' : '') + '</section>';

      var blocks = out.querySelectorAll('.rag-block');
      if (reduce) {
        blocks.forEach(function (b) { b.classList.add('is-shown'); });
        setStep(3);
        return;
      }
      setStep(0);
      blocks.forEach(function (b, i) {
        timers.push(setTimeout(function () {
          b.classList.add('is-shown');
          setStep(i + 1);
        }, 300 + i * 600));
      });
    }

    root.querySelectorAll('[data-rag-count]').forEach(function (el) { el.textContent = DOCS.length; });

    // 처음 보일 때 첫 번째 예시를 한 번 보여 줌
    if (chips.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) {
          io.disconnect();
          if (!out.classList.contains('is-visible')) { input.value = chips[0].getAttribute('data-q'); run(input.value, true); }
        }
      }, { threshold: 0.35 });
      io.observe(root);
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); });
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        input.value = chip.getAttribute('data-q');
        run(input.value);
      });
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})();
