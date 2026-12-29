const writing = [
  '검은 공간에 한 줄기 빛처럼 뻗는 형상을 그렸다. 선이 갈라지고 다시 모이는 과정을 따라 타이포그래피와 사진의 리듬을 연결했다.',
  '각기 다른 필체와 색을 한 단어 안에 모았다. 푸른 배경 위에서 서로 다른 글자가 저마다의 목소리를 내도록 했다.',
  '한여름의 파란빛 안에 두 개의 둥근 봉우리를 놓았다. 같은 윤곽 안의 질감과 장면을 바꾸며 여름의 기억을 담았다.',
  '검은 바탕과 넓은 여백 사이로 인물과 디테일을 번갈아 배치했다. 얇은 글자와 빛의 대비가 시선의 속도를 조절한다.',
  '뾰족하게 뻗는 획과 묵직한 자폭으로 펑크의 에너지를 담았다. 노랑에서 빨강으로 타오르는 색이 글자의 움직임을 강조한다.',
  '도시를 위에서 내려다본 듯한 구조 속에 어두운 원을 배치했다. 보라와 푸른 빛이 남긴 흔적으로 정전 직전의 도시를 상상했다.',
  '가는 획과 굵은 획이 만나는 지점을 한글 낱자마다 다르게 다듬었다. 한 글자에서 문장으로 길어질 때 여백이 만드는 박자를 살폈다.',
  '글자에서 떨어져 나가는 가느다란 점들로 하강의 속도를 표현했다. 제목을 가로와 세로로 달리 쌓으며 방향이 바뀌는 순간을 보여준다.',
  '초록과 빨강이 부딪히는 긴장감을 구불구불한 글자에 옮겼다. 획을 뾰족하게 뻗어 글자 사이에도 작은 움직임을 남겼다.',
  '붉은 면과 푸른 면이 맞닿은 자리에 작은 노란 점을 놓았다. 색과 겹침의 위치를 달리하며 한 장면에 남은 감정의 흔적을 따라간다.',
  '손으로 휘갈긴 듯한 선에서 꽃과 글자의 형태를 함께 찾았다. 선의 굵기와 굴곡이 작은 화면에서도 표정처럼 보이도록 했다.',
  '맑은 하늘과 구름 사이로 가볍게 흐르는 글씨를 그렸다. 손끝에서 피어나는 이미지와 가느다란 획을 한 장면으로 이어 붙였다.',
  '생활의 흔적이 남은 방에 파란 손글씨를 얹었다. 사진의 차분한 질감과 빠르게 그은 획 사이에 감정의 차이를 남겼다.',
  '가느다란 획을 길게 늘이고 글자 사이에 숨 쉴 간격을 두었다. 같은 글씨를 밝고 어두운 바탕에 놓아 문장이 남기는 여운을 비교했다.',
  '건반 위에 작은 무대를 세우고 여러 소품을 배열했다. 채널의 얼굴이 되는 한 장면에서 각각의 소리가 떠오르도록 구성했다.',
  '명암이 큰 사진과 유연한 한글 획을 나란히 두었다. 글자의 긴 꼬리와 여백이 빛이 들어오는 방향을 따라가도록 했다.',
  '어두운 바탕 위에 금속처럼 빛나는 한 글자를 놓았다. 같은 형태를 반복하면서 빛이 끊기고 다시 나타나는 순간을 실험했다.',
  '기울어진 글자와 넓게 뻗는 획으로 속도감을 만들었다. 짙은 초록과 옅은 노랑을 오가며 화면에 따라 로고의 인상을 바꿨다.',
  '정교한 선과 작은 문자가 쌓인 화면에 일그러진 파형을 더했다. 질서와 간섭이 맞물리는 방식으로 소리의 변화를 시각화했다.',
  '야자수와 자동차를 길게 이어진 원근 속에 배치했다. 해가 지면서 분홍과 보라로 변하는 거리의 색을 장면마다 달리 담았다.',
  '화살표를 닮은 획을 반복해 글자에 방향을 부여했다. 파랑과 형광 연두를 인쇄물과 패키지로 옮기며 같은 규칙을 이어 갔다.',
  '수면에 닿은 손끝과 그 주변의 파문을 이미지의 중심으로 삼았다. 흑백과 푸른빛을 오가며 기억이 흐려지는 감각을 담았다.',
  '넓고 단단한 검은 글자에서 각진 모서리와 둥근 곡선의 균형을 찾았다. 로고가 실제 공간에 놓였을 때의 비례까지 살폈다.',
  '야구에서 가져온 여러 기호를 작은 빛의 단위로 바꾸었다. 반복 간격과 색을 달리해 멀리서는 패턴으로, 가까이서는 개별 도형으로 읽히게 했다.'
]
const dialog = $('modal'),
  grid = $('grid'),
  scrollPane = $('scroll'),
  zoneBar = $('zones')
let selected = -1,
  screen = '',
  startTouch
const cleared = new Set()

function show(s, title) {
  screen = s;
  for (let k of ['work', 'grid', 'about']) $(k).hidden = k !== s
  $('title').textContent = title;
  $('prev').hidden = $('next').hidden = s !== 'work';
  $('list').hidden = s === 'grid'
  if (!dialog.open) dialog.showModal();
  scrollPane.scrollTop = 0;
  cancelMotion()
}

function viewWork(i) {
  selected = mod(i, 24);
  let p = data[selected];
  cleared.add(selected)
  $('cover').src = p.original;
  $('cover').alt = p.title
  $('h1').textContent = p.title
  $('meta').textContent = areas[order.indexOf(selected) >> 2] + '    /    작업 소개 초안'
  $('note').textContent = writing[selected]
  $('hint').textContent = '작업 이미지 ' + p.details.length + '장  ↓'
  $('details').replaceChildren(...p.details.map((s, j) => {
    let e = new Image;
    e.alt = p.title + ' ' + (j + 1);
    e.loading = j === 0 ? 'eager' : 'lazy';
    e.src = s;
    return e
  }))
  show('work', String(selected + 1).padStart(2, '0') + '  /  24')
}

function setupGallery() {
  data.forEach((p, i) => {
    let btn = document.createElement('button'),
      im = new Image;
    im.onerror = () => {
      im.onerror = null;
      im.src = p.original
    };
    im.src = p.thumb;
    im.alt = '';
    let desc = document.createElement('small');
    desc.textContent = areas[order.indexOf(i) >> 2];
    btn.append(im, p.title, desc);
    btn.onclick = () => viewWork(i);
    grid.append(btn)
  })
}

function gallery() {
  show('grid', '작품 전체 24');
  $('details').replaceChildren()
}
$('all').onclick = $('skip').onclick = $('list').onclick = gallery
$('aboutBtn').onclick = () => show('about', '마을 소개')
$('prev').onclick = () => viewWork(selected - 1);
$('next').onclick = $('more').onclick = () => viewWork(selected + 1)
$('close').onclick = $('back').onclick = () => dialog.close()
dialog.onclose = () => {
  screen = '';
  $('details').replaceChildren();
  if (ready) $('c').focus()
}
dialog.onclick = e => {
  if (e.target === dialog) {
    let r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
}
scrollPane.addEventListener('touchstart', e => {
  startTouch = e.touches.length === 1 ? e.touches[0] : null
}, {
  passive: true
})
scrollPane.addEventListener('touchend', e => {
  if (screen !== 'work' || !startTouch || e.touches.length) return;
  let end = e.changedTouches[0],
    a = end.clientX - startTouch.clientX,
    b = end.clientY - startTouch.clientY;
  if (abs(a) > 85 && abs(a) > abs(b) * 2.4) viewWork(selected + (a < 0 ? 1 : -1));
  startTouch = null
}, {
  passive: true
})
