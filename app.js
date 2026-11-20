const STORAGE_KEY = 'bookmarks';

const form = document.getElementById('bookmark-form');
const list = document.getElementById('bookmark-list');
const search = document.getElementById('search');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const urlInput = document.getElementById('url');
const titleInput = document.getElementById('title');
const tagsInput = document.getElementById('tags');

let editingId = null;

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function getBookmarks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const bookmarks = raw ? JSON.parse(raw) : [];

  let changed = false;
  bookmarks.forEach((bookmark) => {
    if (!bookmark.id) {
      bookmark.id = generateId();
      changed = true;
    }
  });
  if (changed) saveBookmarks(bookmarks);

  return bookmarks;
}

function saveBookmarks(bookmarks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
}

const UNCATEGORIZED = 'Uncategorized';

function groupByTag(bookmarks) {
  const groups = {};

  bookmarks.forEach((bookmark) => {
    const tags = bookmark.tags.length > 0 ? bookmark.tags : [UNCATEGORIZED];
    tags.forEach((tag) => {
      if (!groups[tag]) groups[tag] = [];
      groups[tag].push(bookmark);
    });
  });

  return groups;
}

function filterBookmarks(bookmarks, query) {
  const term = query.trim().toLowerCase();
  if (!term) return bookmarks;

  return bookmarks.filter((bookmark) => {
    return (
      bookmark.title.toLowerCase().includes(term) ||
      bookmark.url.toLowerCase().includes(term) ||
      bookmark.tags.some((tag) => tag.toLowerCase().includes(term))
    );
  });
}

function renderBookmarks() {
  const bookmarks = filterBookmarks(getBookmarks(), search.value);
  const groups = groupByTag(bookmarks);
  list.innerHTML = '';

  const tagNames = Object.keys(groups).sort((a, b) => {
    if (a === UNCATEGORIZED) return 1;
    if (b === UNCATEGORIZED) return -1;
    return a.localeCompare(b);
  });

  tagNames.forEach((tag) => {
    const groupItem = document.createElement('li');
    groupItem.className = 'tag-group';

    const heading = document.createElement('h2');
    heading.textContent = tag;
    groupItem.appendChild(heading);

    const groupList = document.createElement('ul');

    groups[tag].forEach((bookmark) => {
      const item = document.createElement('li');

      const info = document.createElement('div');
      info.className = 'bookmark-info';

      const link = document.createElement('a');
      link.href = bookmark.url;
      link.textContent = bookmark.title || bookmark.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      info.appendChild(link);

      if (bookmark.tags.length > 0) {
        const tags = document.createElement('span');
        tags.className = 'tags';
        tags.textContent = bookmark.tags.join(', ');
        info.appendChild(tags);
      }

      item.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'bookmark-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'edit-btn';
      editBtn.textContent = 'Edit';
      editBtn.dataset.id = bookmark.id;
      actions.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'delete-btn';
      deleteBtn.textContent = 'Delete';
      deleteBtn.dataset.id = bookmark.id;
      actions.appendChild(deleteBtn);

      item.appendChild(actions);
      groupList.appendChild(item);
    });

    groupItem.appendChild(groupList);
    list.appendChild(groupItem);
  });
}

function startEdit(id) {
  const bookmark = getBookmarks().find((b) => b.id === id);
  if (!bookmark) return;

  editingId = id;
  urlInput.value = bookmark.url;
  titleInput.value = bookmark.title;
  tagsInput.value = bookmark.tags.join(', ');
  submitBtn.textContent = 'Update';
  cancelBtn.hidden = false;
  urlInput.focus();
}

function cancelEdit() {
  editingId = null;
  form.reset();
  submitBtn.textContent = 'Save';
  cancelBtn.hidden = true;
}

function deleteBookmark(id) {
  const bookmarks = getBookmarks().filter((b) => b.id !== id);
  saveBookmarks(bookmarks);
  if (editingId === id) cancelEdit();
  renderBookmarks();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const url = urlInput.value;
  const title = titleInput.value;
  const tags = tagsInput.value
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

  const bookmarks = getBookmarks();

  if (editingId) {
    const bookmark = bookmarks.find((b) => b.id === editingId);
    if (bookmark) {
      bookmark.url = url;
      bookmark.title = title;
      bookmark.tags = tags;
    }
  } else {
    bookmarks.push({ id: generateId(), url, title, tags });
  }

  saveBookmarks(bookmarks);
  cancelEdit();
  renderBookmarks();
});

cancelBtn.addEventListener('click', () => {
  cancelEdit();
});

list.addEventListener('click', (event) => {
  const editId = event.target.closest('.edit-btn')?.dataset.id;
  const deleteId = event.target.closest('.delete-btn')?.dataset.id;

  if (editId) startEdit(editId);
  if (deleteId) deleteBookmark(deleteId);
});

search.addEventListener('input', renderBookmarks);

renderBookmarks();
