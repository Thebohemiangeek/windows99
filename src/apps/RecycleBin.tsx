import { Icon } from '../components/icons';

export function RecycleBin() {
  return (
    <div className="app-recycle">
      <div className="recycle-body sunken" tabIndex={0} data-autofocus aria-label="Recycle Bin contents">
        <Icon name="recycle" size={48} />
        <div>
          <p>
            <strong>The Recycle Bin is empty.</strong>
          </p>
          <p>
            It was last emptied in 2026, when this project’s Gatsby 2 starter, styled-components, moment.js and the
            react95 UI kit were thrown out in favour of a hand-built window manager.
          </p>
        </div>
      </div>
      <p className="status-bar">
        <span>0 object(s)</span>
        <span>0 bytes</span>
      </p>
    </div>
  );
}
