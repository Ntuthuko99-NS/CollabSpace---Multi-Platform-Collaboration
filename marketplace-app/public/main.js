const categoryGrid = document.getElementById('categoryGrid');
const listingList = document.getElementById('listingList');

// Redirect to login if no token present
const token = localStorage.getItem('auth_token');
if (!token) {
  window.location.href = '/login.html';
}

async function fetchJson(url){
  const res = await fetch(url);
  if(!res.ok) throw new Error(`Failed to fetch ${url}`);
  return res.json();
}

function createCategoryCard(category){
  const card = document.createElement('div');
  card.className = 'category-card';
  card.innerHTML = `
    <div class="icon">${category.icon}</div>
    <div class="name">${category.name}</div>
  `;
  return card;
}

function createListingMedia(listing){
  const a = document.createElement('a');
  a.className = 'media';
  a.href = '#';
  a.innerHTML = `
    <span class="distance">${listing.distanceKm}km</span>
    <img alt="${listing.title}" src="${listing.imageUrl}"/>
    <button class="like" aria-label="like">♡</button>
  `;
  return a;
}

function createListingCard(listing){
  const card = document.createElement('article');
  card.className = 'listing-card';
  card.appendChild(createListingMedia(listing));
  const meta = document.createElement('div');
  meta.className = 'listing-meta';
  meta.innerHTML = `
    <div class="listing-title">${listing.title}</div>
    <div class="listing-sub">${listing.description}</div>
    <div class="price">$${listing.price}</div>
  `;
  card.appendChild(meta);
  return card;
}

function renderRows(listings){
  // Render as two-up rows to mimic the screenshot layout
  listingList.innerHTML = '';
  for(let i=0;i<listings.length;i+=2){
    const row = document.createElement('div');
    row.className = 'row';
    row.appendChild(createListingCard(listings[i]));
    if(listings[i+1]) row.appendChild(createListingCard(listings[i+1]));
    listingList.appendChild(row);
  }
}

async function init(){
  const [{categories},{listings}] = await Promise.all([
    fetchJson('/api/categories'),
    fetchJson('/api/listings')
  ]);

  categoryGrid.innerHTML = '';
  categories.forEach(c => categoryGrid.appendChild(createCategoryCard(c)));
  renderRows(listings);
}

init().catch(err => {
  console.error(err);
  listingList.innerHTML = `<div style="color:#b91c1c">Failed to load data.</div>`;
});

