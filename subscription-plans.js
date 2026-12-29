/* UNI-CO STORE subscription plans.
 * Public plan information only: no billing is started by this page.
 * Paid subscriptions stay unavailable until provider billing, webhooks,
 * cancellation, refunds and account entitlements pass end-to-end tests.
 */
(() => {
  const nav = document.querySelector('.market-nav');
  const host = document.getElementById('routeView');
  if (!nav || !host) return;

  if (!nav.querySelector('a[href="#/plans"]')) {
    const link = document.createElement('a');
    link.href = '#/plans';
    link.textContent = 'Plans';
    nav.append(link);
  }

  const plans = {
    plus: { monthly: '$4.99', yearly: '$49.99' },
    business: { monthly: '$9.99', yearly: '$99.99' }
  };

  function renderPlans() {
    const path = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (path !== 'plans') return;
    host.innerHTML = `
      <section class="market-page-heading plans-heading">
        <span class="eyebrow">GROW AT YOUR OWN PACE</span>
        <h1>One marketplace.<br><em>Plans that grow with you.</em></h1>
        <p>Start free. Upgrade only when the extra tools make sense for your business. Customers can always browse without a subscription.</p>
      </section>
      <section class="plans-wrap" aria-label="UNI-CO subscription plans">
        <div class="plans-billing-switch" role="group" aria-label="Billing period">
          <button type="button" class="is-active" data-period="monthly" aria-pressed="true">Monthly</button>
          <button type="button" data-period="yearly" aria-pressed="false">Yearly <span>Save up to 2 months</span></button>
        </div>
        <div class="plans-grid">
          <article class="plan-card">
            <span class="plan-kicker">GET STARTED</span><h2>Basic</h2>
            <p class="plan-summary">For individuals and new sellers testing the marketplace.</p>
            <div class="plan-price"><strong>Free</strong><small>forever</small></div>
            <ul><li>One basic store</li><li>Product listings and catalogue discovery</li><li>Seller-controlled cross-store requests</li><li>Standard store presentation</li><li>Core seller workspace</li></ul>
            <button type="button" class="plan-action plan-action-primary" data-plan="free">Start free</button>
            <small class="plan-foot">No marketplace commission on ordinary sales.</small>
          </article>
          <article class="plan-card plan-card-featured">
            <span class="plan-kicker">FOR GROWING SELLERS</span><h2>Plus</h2>
            <p class="plan-summary">More control over your storefront and a clearer view of performance.</p>
            <div class="plan-price"><strong data-price="plus">$4.99</strong><small data-period-label>/ month</small></div>
            <ul><li>Everything in Basic</li><li>Premium storefront themes and branding</li><li>More product presentation options</li><li>Store performance insights</li><li>Expanded store customization</li><li>Priority support queue (planned)</li></ul>
            <button type="button" class="plan-action" disabled aria-disabled="true">Premium billing coming soon</button>
            <small class="plan-foot">Indicative launch price. Not currently purchasable.</small>
          </article>
          <article class="plan-card">
            <span class="plan-kicker">FOR ESTABLISHED TEAMS</span><h2>Business</h2>
            <p class="plan-summary">Advanced tools for sellers managing larger catalogues and teams.</p>
            <div class="plan-price"><strong data-price="business">$9.99</strong><small data-period-label>/ month</small></div>
            <ul><li>Everything in Plus</li><li>Advanced analytics and export tools</li><li>Team roles and store workflows (planned)</li><li>Bulk catalogue tools (planned)</li><li>Campaign and promotion controls (planned)</li><li>Enhanced integration options as available</li></ul>
            <button type="button" class="plan-action" disabled aria-disabled="true">Business billing coming soon</button>
            <small class="plan-foot">Indicative launch price. Not currently purchasable.</small>
          </article>
          <article class="plan-card">
            <span class="plan-kicker">FOR LARGE ORGANIZATIONS</span><h2>Enterprise</h2>
            <p class="plan-summary">A tailored setup for brands, multi-store operators and larger companies.</p>
            <div class="plan-price"><strong>Custom</strong><small>by agreement</small></div>
            <ul><li>Multi-store organization structure</li><li>Custom onboarding and integration scope</li><li>Advanced permissions and reporting (planned)</li><li>Dedicated service terms</li><li>Volume-based commercial options</li></ul>
            <a class="plan-action plan-action-secondary" href="#/connect">Explore business setup</a>
            <small class="plan-foot">Availability and scope require review.</small>
          </article>
        </div>
        <p class="plans-disclaimer">Prices are proposed launch prices, shown in USD for planning only. Final prices, taxes, billing currency and availability will be confirmed before launch. No subscription is being charged today. Plan features marked planned are not live yet.</p>
      </section>
      <section class="plans-extra">
        <div><span class="eyebrow">MORE WAYS UNI-CO CAN EARN</span><h2>Revenue beyond subscriptions.</h2><p>Optional services can support the platform without taking a compulsory cut from ordinary seller sales.</p></div>
        <div class="plans-extra-grid">
          <article><b>Promoted discovery</b><p>Optional paid visibility for sellers, clearly labelled and never disguised as organic ranking.</p><small>Future feature</small></article>
          <article><b>Business integrations</b><p>Paid setup or service tiers for approved catalogue, inventory and workflow integrations.</p><small>Future feature</small></article>
          <article><b>Enterprise services</b><p>Custom onboarding, support and organization tools for larger companies.</p><small>Requires delivery capability</small></article>
        </div>
      </section>
      <section class="plans-faq">
        <h2>Fair by default</h2>
        <details><summary>Do customers need to pay to shop?</summary><p>No. Browsing and ordinary customer accounts are intended to remain free.</p></details>
        <details><summary>Will UNI-CO charge sellers commission on every sale?</summary><p>No compulsory marketplace commission is part of the current business model. Optional paid store tools and services are separate.</p></details>
        <details><summary>Can I cancel a paid plan?</summary><p>Paid subscriptions are not available yet. Before launch, the billing flow must explain renewal dates, cancellation, refunds and what happens to premium features after a plan ends.</p></details>
      </section>`;
    nav.querySelectorAll('a').forEach(a => {
      const active = a.getAttribute('href') === '#/plans';
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    host.querySelectorAll('[data-period]').forEach(button => {
      button.addEventListener('click', () => {
        const period = button.dataset.period;
        host.querySelectorAll('[data-period]').forEach(item => {
          const selected = item === button;
          item.classList.toggle('is-active', selected);
          item.setAttribute('aria-pressed', String(selected));
        });
        host.querySelectorAll('[data-price]').forEach(price => {
          const plan = price.dataset.price;
          price.textContent = plans[plan][period];
        });
        host.querySelectorAll('[data-period-label]').forEach(label => {
          label.textContent = period === 'yearly' ? '/ year' : '/ month';
        });
      });
    });
    host.querySelector('[data-plan="free"]')?.addEventListener('click', () => {
      document.getElementById('sellerStart')?.click();
    });
  }

  window.addEventListener('hashchange', renderPlans);
  renderPlans();
})();
