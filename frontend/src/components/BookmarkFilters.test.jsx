import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BookmarkFilters from './BookmarkFilters.jsx';

afterEach(cleanup);

const props = {
  collections: [{ id: 'collection-1', name: 'Reading' }],
  tags: [{ id: 'tag-1', name: 'Java' }, { id: 'tag-2', name: 'Design' }],
  searchText: '',
  collectionId: '',
  favorite: '',
  tagIds: [],
  activeFilterCount: 0,
  tagError: '',
  onSearch: vi.fn(),
  onCollectionChange: vi.fn(),
  onFavoriteChange: vi.fn(),
  onToggleTag: vi.fn(),
  onClear: vi.fn(),
};

describe('BookmarkFilters', () => {
  it('exposes collection, favorite, search and tag filter changes', () => {
    const handlers = {
      onSearch: vi.fn(),
      onCollectionChange: vi.fn(),
      onFavoriteChange: vi.fn(),
      onToggleTag: vi.fn(),
    };
    render(<BookmarkFilters {...props} {...handlers} />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'spring' } });
    fireEvent.change(screen.getByLabelText('Collection'), { target: { value: 'inbox' } });
    fireEvent.change(screen.getByLabelText('Favorites'), { target: { value: 'false' } });
    fireEvent.click(screen.getByLabelText('Java'));

    expect(handlers.onSearch).toHaveBeenCalledWith('spring');
    expect(handlers.onCollectionChange).toHaveBeenCalledWith('inbox');
    expect(handlers.onFavoriteChange).toHaveBeenCalledWith('false');
    expect(handlers.onToggleTag).toHaveBeenCalledWith('tag-1');
  });

  it('shows a neutral empty state when the user has no tags', () => {
    render(<BookmarkFilters {...props} tags={[]} />);

    fireEvent.click(screen.getByText('Tags').closest('summary'));

    expect(screen.getByText('No tags yet')).toBeTruthy();
    expect(screen.getByText('Tags you add to bookmarks will appear here.')).toBeTruthy();
    expect(screen.queryByText('Unavailable')).toBeNull();
  });

  it('shows active filter indicators and clears all filters', () => {
    const onClear = vi.fn();
    render(<BookmarkFilters
      {...props}
      searchText="spring"
      collectionId="inbox"
      favorite="true"
      tagIds={['tag-1']}
      activeFilterCount={4}
      onClear={onClear}
    />);

    const activeFilters = screen.getByRole('region', { name: 'Bookmark search and filters' }).textContent;
    expect(activeFilters).toContain('Search: spring');
    expect(activeFilters).toContain('Collection: Inbox');
    expect(activeFilters).toContain('Favorites');
    expect(activeFilters).toContain('Tag: Java');
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
