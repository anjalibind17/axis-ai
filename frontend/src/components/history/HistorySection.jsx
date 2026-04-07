import SectionCard from "./SectionCard";
import EmptyState from "./EmptyState";
import ItemCard from "./ItemCard";
import LoadingCards from "./LoadingCards";

export default function HistorySection({
  title,
  icon,
  items = [],
  loading,
  emptyTitle,
  emptyText,
  getTitle,
  getSubtitle,
  getDetails,
  getItemTitle,
  getItemSubtitle,
  getItemKey,
  onDeleteItem,
  deletingItemId,
}) {
  const resolveTitle = getItemTitle || getTitle || ((item) => item?.title || "Untitled");
  const resolveSubtitle =
    getItemSubtitle || getSubtitle || (() => "");
  const resolveDetails = getDetails || (() => []);

  return (
    <SectionCard title={title} icon={icon} count={items.length}>
      {loading ? (
        <LoadingCards />
      ) : items.length > 0 ? (
        <div className="space-y-2.5">
          {items.map((item, index) => (
            <ItemCard
              key={getItemKey ? getItemKey(item, index) : index}
              title={resolveTitle(item, index)}
              subtitle={resolveSubtitle(item, index)}
              details={resolveDetails(item, index)}
              deleting={deletingItemId === item?._id}
              onDelete={
                onDeleteItem
                  ? () => onDeleteItem(item, index)
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState title={emptyTitle} text={emptyText} icon={icon} />
      )}
    </SectionCard>
  );
}
