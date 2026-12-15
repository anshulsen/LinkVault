import BookmarkCard from './BookmarkCard.jsx';

export default function BookmarkGrid({ bookmarks, collections, onEdit, onDelete, onToggleFavorite, updatingFavorites }) {
  const namesById = new Map(collections.map((collection) => [collection.id, collection.name]));

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {bookmarks.map((bookmark) => (
        <BookmarkCard
          key={bookmark.id}
          bookmark={bookmark}
          collectionName={namesById.get(bookmark.collectionId)}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleFavorite={onToggleFavorite}
          favoriteUpdating={updatingFavorites.has(bookmark.id)}
        />
      ))}
    </div>
  );
}
