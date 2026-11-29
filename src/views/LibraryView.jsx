import { useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { searchLibrary } from '../domain/library.js';
import { LIBRARY_SOURCE_NOTE } from '../data/library.js';
import { FoodList } from '../components/LibraryPicker.jsx';
import FoodEditor from '../components/FoodEditor.jsx';
import Sheet from '../components/Sheet.jsx';
import Icon from '../components/Icon.jsx';

export default function LibraryView() {
  const { library, saveFood, resetFood, deleteCustomFood } = useStore();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | item
  const results = useMemo(() => searchLibrary(library, query), [library, query]);
  const close = () => setEditing(null);
  const item = editing && editing !== 'new' ? editing : null;

  return (
    <section className="view">
      <header className="view-head row-between">
        <h1>Food library</h1>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
          <Icon name="plus" size={18} /> New food
        </button>
      </header>
      <label className="field search">
        <span className="sr-only">Search foods</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${library.length} foods`} />
      </label>

      <div className="card flush">
        <FoodList
          items={results}
          grouped={!query}
          onPick={setEditing}
          renderBadge={(i) =>
            !i.builtIn ? <span className="tag tag-mine">Mine</span> : i.edited ? <span className="tag tag-mine">Edited</span> : null
          }
        />
      </div>

      <footer className="source-note">
        <strong>Source.</strong> {LIBRARY_SOURCE_NOTE}
      </footer>

      <Sheet open={editing !== null} title={editing === 'new' ? 'New food' : 'Edit food'} onClose={close}>
        {editing !== null && (
          <FoodEditor
            key={item?.id ?? 'new'}
            item={item}
            onSave={async (food) => {
              await saveFood(food);
              close();
            }}
            onReset={
              item?.builtIn && item.edited
                ? async () => {
                    await resetFood(item.id);
                    close();
                  }
                : undefined
            }
            onDelete={
              item && !item.builtIn
                ? async () => {
                    if (window.confirm(`Delete "${item.name}" from your foods? Past entries keep their numbers.`)) {
                      await deleteCustomFood(item.id);
                      close();
                    }
                  }
                : undefined
            }
          />
        )}
      </Sheet>
    </section>
  );
}
