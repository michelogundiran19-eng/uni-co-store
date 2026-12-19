/* Curated external marketplace directory. These are outbound links, not claims of integration. */
(() => {
  const grid = document.getElementById('globalStoresGrid');
  const search = document.getElementById('globalStoreSearch');
  const count = document.getElementById('globalStoreCount');
  if (!grid || !search || !count) return;

  const marketplaces = [
    {name:'Jumia',region:'Africa',country:'Nigeria and multiple African markets',category:'General shopping',url:'https://www.jumia.com/'},
    {name:'Konga',region:'Africa',country:'Nigeria',category:'General shopping',url:'https://www.konga.com/'},
    {name:'Amazon',region:'Global',country:'Multiple countries',category:'General shopping',url:'https://www.amazon.com/'},
    {name:'eBay',region:'Global',country:'International',category:'Marketplace',url:'https://www.ebay.com/'},
    {name:'AliExpress',region:'Global',country:'International',category:'Global retail',url:'https://www.aliexpress.com/'},
    {name:'Temu',region:'Global',country:'Multiple markets',category:'General shopping',url:'https://www.temu.com/'},
    {name:'Etsy',region:'Global',country:'International',category:'Handmade and vintage',url:'https://www.etsy.com/'},
    {name:'Walmart',region:'North America',country:'United States',category:'General shopping',url:'https://www.walmart.com/'},
    {name:'Target',region:'North America',country:'United States',category:'General shopping',url:'https://www.target.com/'},
    {name:'Best Buy',region:'North America',country:'United States and Canada',category:'Electronics',url:'https://www.bestbuy.com/'},
    {name:'Flipkart',region:'Asia',country:'India',category:'General shopping',url:'https://www.flipkart.com/'},
    {name:'Noon',region:'Middle East',country:'UAE, Saudi Arabia and Egypt',category:'General shopping',url:'https://www.noon.com/'},
    {name:'Takealot',region:'Africa',country:'South Africa',category:'General shopping',url:'https://www.takealot.com/'},
    {name:'Mercado Libre',region:'Latin America',country:'Multiple Latin American markets',category:'Marketplace',url:'https://www.mercadolibre.com/'},
    {name:'Rakuten',region:'Asia',country:'Japan and international',category:'Marketplace',url:'https://www.rakuten.com/'},
    {name:'Carrefour',region:'Global',country:'Multiple countries',category:'Retail',url:'https://www.carrefour.com/'},
    {name:'ASOS',region:'Europe',country:'United Kingdom and international',category:'Fashion',url:'https://www.asos.com/'},
    {name:'Zalando',region:'Europe',country:'Multiple European countries',category:'Fashion',url:'https://www.zalando.com/'}
  ];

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
      const link = document.createElement('a');
      link.className = 'global-store-link';
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Visit official website ↗';
      details.append(title,region,category,link);
      card.append(mark,details);
      grid.appendChild(card);
    });
    count.textContent = visible.length + ' marketplaces listed';
    const empty = document.getElementById('globalStoresEmpty');
    if (empty) empty.hidden = visible.length > 0;
  }
  search.addEventListener('input', render);
  render();
})();