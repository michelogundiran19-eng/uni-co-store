/* Global marketplace connection directory. No product is shown as connected until an authorized feed is configured. */
(() => {
  const grid = document.getElementById('globalStoresGrid');
  const search = document.getElementById('globalStoreSearch');
  const count = document.getElementById('globalStoreCount');
  if (!grid || !search || !count) return;

  const marketplaces = [
    {name:'Jumia',region:'Africa',country:'Nigeria and multiple African markets',category:'General shopping',feedId:'jumia'},
    {name:'Konga',region:'Africa',country:'Nigeria',category:'General shopping',feedId:'konga'},
    {name:'Amazon',region:'Global',country:'Multiple countries',category:'General shopping',feedId:'amazon'},
    {name:'eBay',region:'Global',country:'International',category:'Marketplace',feedId:'ebay'},
    {name:'AliExpress',region:'Global',country:'International',category:'Global retail',feedId:'aliexpress'},
    {name:'Temu',region:'Global',country:'Multiple markets',category:'General shopping',feedId:'temu'},
    {name:'Etsy',region:'Global',country:'International',category:'Handmade and vintage',feedId:'etsy'},
    {name:'Walmart',region:'North America',country:'United States',category:'General shopping',feedId:'walmart'},
    {name:'Target',region:'North America',country:'United States',category:'General shopping',feedId:'target'},
    {name:'Best Buy',region:'North America',country:'United States and Canada',category:'Electronics',feedId:'bestbuy'},
    {name:'Flipkart',region:'Asia',country:'India',category:'General shopping',feedId:'flipkart'},
    {name:'Noon',region:'Middle East',country:'UAE, Saudi Arabia and Egypt',category:'General shopping',feedId:'noon'},
    {name:'Takealot',region:'Africa',country:'South Africa',category:'General shopping',feedId:'takealot'},
    {name:'Mercado Libre',region:'Latin America',country:'Multiple Latin American markets',category:'Marketplace',feedId:'mercadolibre'},
    {name:'Rakuten',region:'Asia',country:'Japan and international',category:'Marketplace',feedId:'rakuten'},
    {name:'Carrefour',region:'Global',country:'Multiple countries',category:'Retail',feedId:'carrefour'},
    {name:'ASOS',region:'Europe',country:'United Kingdom and international',category:'Fashion',feedId:'asos'},
    {name:'Zalando',region:'Europe',country:'Multiple European countries',category:'Fashion',feedId:'zalando'}
  ];

  let connectedPartners = new Set();

  function render() {
    const term = search.value.trim().toLocaleLowerCase();
    const visible = marketplaces.filter(item =>
      [item.name,item.region,item.country,item.category].join(' ').toLocaleLowerCase().includes(term)
    );
    grid.replaceChildren();
    visible.forEach(item => {
      const card = document.createElement('article');
      card.className = 'global-store-card';
      const mark = document.createElement('div');
      mark.className = 'global-store-mark';
      mark.textContent = item.name.slice(0,1);
      const details = document.createElement('div');
      details.className = 'global-store-details';
      const title = document.createElement('h3');
      title.textContent = item.name;
      const region = document.createElement('p');
      region.textContent = item.region + ' · ' + item.country;
      const category = document.createElement('small');
      category.textContent = item.category;
      const status = document.createElement('small');
      status.className = 'partner-connection-status';
      const connected = connectedPartners.has(item.feedId);
      status.textContent = connected ? 'Product feed connected · see main catalogue' : 'Product connection pending';
      status.dataset.connected = String(connected);
      details.append(title,region,category,status);
      card.append(mark,details);
      grid.appendChild(card);
    });
    count.textContent = visible.length + ' marketplaces listed';
    const empty = document.getElementById('globalStoresEmpty');
    if (empty) empty.hidden = visible.length > 0;
  }
  search.addEventListener('input', render);
  render();
  fetch('/api/partner-products', { headers: { Accept: 'application/json' }, cache: 'no-store' })
    .then(response => response.ok ? response.json() : Promise.reject(new Error('Partner status unavailable')))
    .then(payload => {
      connectedPartners = new Set((payload.partners || []).map(partner =>
        String(partner.partner || '').toLocaleLowerCase().replace(/[^a-z0-9]+/g, '')
      ));
      // Match the stable partner ID as well as the displayed retailer name.
      (payload.partners || []).forEach(partner => {
        const name = String(partner.partner || '').toLocaleLowerCase();
        const match = marketplaces.find(item => item.name.toLocaleLowerCase() === name);
        if (match) connectedPartners.add(match.feedId);
      });
      render();
    })
    .catch(() => { /* Keep all integrations visibly pending if status cannot be verified. */ });
})();