import { Icon } from '../components/icons';

const operations = [
  { name: 'Reserve (Insert At The End)', linked: 'O(n)', array: 'O(1)', note: 'There is no tail pointer, so the list walks to the last node first, then changes one link.' },
  { name: 'Priority (Insert After Head)', linked: 'O(1)', array: 'O(n)', note: 'Only two links change. An array shifts every song behind it.' },
  { name: 'Finish Or Skip (Delete Head)', linked: 'O(1)', array: 'O(n)', note: 'The head moves to the next node. An array shifts everything left.' },
  { name: 'Cancel (Delete By Title)', linked: 'O(n)', array: 'O(n)', note: 'The list walks to find the song and the one before it, then skips over it.' },
  { name: 'Search By Title', linked: 'O(n)', array: 'O(n)', note: 'Both look at songs one by one.' },
  { name: 'Traverse', linked: 'O(n)', array: 'O(n)', note: 'Visits every song in order by following next pointers.' },
];

export function GuideView() {
  return (
    <section className="panel guide" aria-labelledby="guide_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h1 id="guide_title" className="panel_title">
            Linked List Guide
          </h1>
          <p className="panel_sub">How The Song Queue Is Stored In This App</p>
        </div>
      </header>

      <div className="guide_block">
        <h2 className="section_title">What Is A Linked List</h2>
        <p>
          A linked list is a chain of nodes. Each node holds its own data and one pointer called next that tells where the following node is. The list itself only remembers one thing: the head, which points to the first node. The last node points to NULL, which means the chain ends there.
        </p>
        <div className="guide_diagram" aria-label="Diagram Of Three Linked Nodes">
          <span className="walk_pointer">head</span>
          {['Now Playing', 'Reserved', 'Reserved'].map((name, index) => (
            <span key={name} className="guide_node_group">
              <Icon name="arrow_right" size={18} />
              <span className="guide_node">
                <span className="guide_data">{name}</span>
                <span className="guide_next">{index < 2 ? 'next' : 'NULL'}</span>
              </span>
            </span>
          ))}
          <span className="guide_node_group">
            <Icon name="arrow_right" size={18} />
            <span className="guide_null">NULL</span>
          </span>
        </div>
      </div>

      <div className="guide_block">
        <h2 className="section_title">How This App Uses It</h2>
        <ul className="guide_list">
          <li>Every reserved song is a node. Its address is the number shown as #12, and it never changes.</li>
          <li>The queue stores only a head pointer, the song now playing. Each song stores only a next pointer. There is no order column, so the order is the chain itself.</li>
          <li>Reserve adds at the end, Priority adds right after the head, Finish or Skip deletes the head and Cancel deletes by title. Each one only rewrites pointers.</li>
          <li>Search and Traverse start at the head and follow next pointers, one song at a time, until the title is found or the chain reaches NULL.</li>
          <li>The Memory tab shows nodes sorted by address, so you can see that the order of the chain does not match the order in memory.</li>
          <li>An integrity check walks the list and reports loops, unreachable songs and a wrong length.</li>
        </ul>
      </div>

      <div className="guide_block">
        <h2 className="section_title">Linked List Compared With An Array</h2>
        <div className="table_wrap">
          <table className="data_table">
            <thead>
              <tr>
                <th>Operation</th>
                <th className="align_center">Linked List</th>
                <th className="align_center">Array</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {operations.map((operation) => (
                <tr key={operation.name}>
                  <td>{operation.name}</td>
                  <td className="align_center mono">{operation.linked}</td>
                  <td className="align_center mono">{operation.array}</td>
                  <td className="cell_wide">{operation.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="panel_note">A linked list suits karaoke because songs are added or removed by changing links, without shifting the other songs. An array wins when you need to jump straight to song number k.</p>
      </div>
    </section>
  );
}
