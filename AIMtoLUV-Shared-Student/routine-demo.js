'use strict';

// Educational simulation: these choices map to fixed products, not an AI model.
const routineChoices = {
  hair: {
    light: ['H02', '산뜻한 세정 루틴을 고르셔서 민트 향 샴푸를 골랐어요.'],
    soft: ['H01', '편안한 일상 루틴을 고르셔서 은은한 허브 향 샴푸를 골랐어요.']
  },
  skin: {
    light: ['S04', '가볍게 바르는 수분 제품을 찾아 세럼을 골랐어요.'],
    soft: ['S03', '부드럽고 편안한 느낌을 원하셔서 촉촉한 크림을 골랐어요.']
  },
  makeup: {
    light: ['M01', '얇고 가볍게 사용할 수 있는 데일리 베이스를 골랐어요.'],
    soft: ['M03', '차분한 느낌을 원하셔서 로즈 컬러의 틴트를 골랐어요.']
  }
};

const routineStart = document.getElementById('routine-start');
const routineCard = document.getElementById('routine-card');
const routineForm = document.getElementById('routine-form');
const routineResult = document.getElementById('routine-result');
let routineSelection = null;


routineStart.addEventListener('click', () => {
  routineCard.hidden = false;
  track("ai_feature_view",{recommendation_type:"simulation",prompt_feature:"recommend"});
  routineStart.hidden = true;
  routineForm.querySelector('input').focus();
});

routineForm.addEventListener('submit', event => {
  event.preventDefault();
  const values = new FormData(routineForm);
  const category = values.get('category');
  const preference = values.get('preference');
  const selection = routineChoices[category]?.[preference];
  if (!selection) return;
  const [id, reason] = selection;
  const product = byId.get(id);
  if (!product) return;
  // An unchanged, already visible result is not a new recommendation.
  if (!routineResult.hidden && routineSelection?.category === category && routineSelection?.preference === preference) return;
  routineSelection = {category, preference, item_id: id};
  track("prompt_submit",{recommendation_type:"simulation",prompt_feature:"recommend",category,preference});
  routineResult.innerHTML = `<p class="eyebrow">추천 결과 · 교육용 시뮬레이션</p><h3>${product.name}</h3><p>${reason}</p><p class="muted">${product.tagline} · ${won(product.price)}</p><a class="primary button-link" href="products/${id.toLowerCase()}.html" id="routine-product">상품 자세히 보기 →</a><div class="routine-feedback" role="group" aria-label="추천 결과 피드백"><button type="button" class="secondary" data-feedback="helpful">도움이 돼요</button><button type="button" class="secondary" data-feedback="not_helpful">아쉬워요</button><button type="button" class="secondary" id="routine-reset">다시 선택하기</button></div><p class="feedback-status" role="status"></p>`;
  routineResult.hidden = false;
  track("response_complete",{recommendation_type:"simulation",prompt_feature:"recommend",result_type:"initial",...routineSelection});
  routineResult.querySelector('h3').setAttribute('tabindex', '-1');
  routineResult.querySelector('h3').focus();
});

routineResult.addEventListener('click', event => {
  if (event.target.closest('#routine-product') && routineSelection) {
    track('select_item',{recommendation_type:'simulation',...routineSelection,item_list_id:'ai_recommendation',ecommerce:{item_list_id:'ai_recommendation',items:[item(byId.get(routineSelection.item_id))]}});
  }
  const feedback = event.target.closest('[data-feedback]');
  if (feedback && routineSelection) {
    track('ai_feedback',{recommendation_type:'simulation',...routineSelection,feedback:feedback.dataset.feedback});
    routineResult.querySelectorAll('[data-feedback]').forEach(button => { button.disabled = true; });
    routineResult.querySelector('.feedback-status').textContent = '의견을 남겨 주셔서 고마워요.';
  }
  if (event.target.closest('#routine-reset')) {
    routineForm.reset();
    routineResult.hidden = true;
    routineResult.replaceChildren();
    routineSelection = null;
    routineForm.querySelector('input').focus();
  }
});
