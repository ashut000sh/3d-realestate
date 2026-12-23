// Data table. On phones each row becomes a small block with the column name before each value,
// so nothing scrolls sideways.
// <Table
//   caption="All bookings"                           read out by screen readers
//   columns={[
//     { label: "Property", cell: (row) => <Link ...>{row.title}</Link>, main: true },
//     { label: "Price", cell: (row) => formatPrice(row.price), align: "right" },
//     { label: "Actions", cell: (row) => <Button ...>, hideLabel: true },
//   ]}
//   rows={bookings}
// />
// main: the row's name (a heading on phones). rowKey: when rows have no id.
// keepColumns: a small table of short values that also fits on a phone as it is.
// open: straight on the page, its first and last column level with the text around it.
const STACKED = {
  table: "max-md:block",
  head: "max-md:sr-only",
  body: "max-md:block",
  row: "max-md:block max-md:px-4 max-md:py-4",
  main: "max-md:block max-md:px-0! max-md:pt-0! max-md:pb-2! max-md:text-base",
  cell: "max-md:flex max-md:min-h-8 max-md:items-center max-md:justify-between max-md:gap-4 max-md:px-0! max-md:py-1! max-md:text-right",
};
const COLUMNS = { table: "", head: "", body: "", row: "", main: "", cell: "" };

export default function Table({
  caption,
  columns,
  rows,
  rowKey = (row) => row.id,
  keepColumns = false,
  open = false,
  className = "",
}) {
  const on = keepColumns ? COLUMNS : STACKED;
  const ends = open ? "first:pl-0 last:pr-0" : "sm:first:pl-6 sm:last:pr-6";
  const pad = `px-4 ${ends} ${keepColumns ? "py-3" : "py-4"}`;
  return (
    // The roles keep it a table for screen readers although CSS turns it into blocks on phones
    <table role="table" className={`w-full text-left text-sm ${on.table} ${className}`}>
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className={on.head}>
        <tr role="row">
          {columns.map((column) => (
            <th
              key={column.label}
              role="columnheader"
              scope="col"
              className={`border-b border-border font-medium text-muted ${pad} py-3! ${column.align === "right" ? "text-right" : ""}`}
            >
              {column.hideLabel ? <span className="sr-only">{column.label}</span> : column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className={on.body}>
        {rows.map((row) => (
          <tr
            key={rowKey(row)}
            role="row"
            className={`border-b border-border last:border-b-0 ${on.row} ${
              open ? "max-md:px-0!" : "transition-colors md:hover:bg-background"
            }`}
          >
            {columns.map((column) => {
              const Cell = column.main ? "th" : "td";
              return (
                <Cell
                  key={column.label}
                  role={column.main ? "rowheader" : "cell"}
                  scope={column.main ? "row" : undefined}
                  className={`align-middle ${pad} ${column.main ? `font-medium ${on.main}` : on.cell} ${
                    column.align === "right" ? "text-right whitespace-nowrap tabular-nums" : ""
                  }`}
                >
                  {!column.main && !column.hideLabel && !keepColumns && (
                    <span aria-hidden="true" className="text-muted md:hidden">
                      {column.label}
                    </span>
                  )}
                  {column.cell(row)}
                </Cell>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
