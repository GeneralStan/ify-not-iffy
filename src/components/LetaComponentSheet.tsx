import * as React from 'react';
import { Badge, Button, Checkbox, DesktopSegmentControl, InputField, MobileSearchInput, RadioButton } from '@leta-io/components';
// The Leta design tokens and type styles, scoped to [data-theme] (as LetaThemeCompare).
import '@leta-io/design-tokens/css';
import '@leta-io/design-tokens/text-styles.css';
import '@fontsource-variable/inter/opsz.css';
import './LetaComponentSheet.css';

/**
 * Step 1.0's "Over 100 components shipped" sheet, made live. The exported sheet (Figma panels on
 * Site Pages: Input Fields 4207:26297, Buttons 4207:25749, Checkboxes 4207:25558, Segment control
 * 4207:26107, Badges 4207:25966, Mobile Search & Filter 4207:26587) stays underneath for the parts
 * that aren't controls (colour palette, loaders, logos, illustrations). Each control panel is drawn
 * over its picture at the Figma panel size, from the published @leta-io/components with the
 * instances' own props, and scaled to the panel's place in the box.
 *
 * Places are in px of the 1024-wide box (the sheet is 1024 x 400; on phones 1024 x 700, where the
 * segment and search panels are cropped out of the picture and aren't drawn).
 */

type Place = { x: number; y: number; w: number };

const PANELS: Record<string, { natural: [number, number]; desk: Place; phone?: Place }> = {
  inputs: { natural: [332, 200], desk: { x: 379, y: 36, w: 274 }, phone: { x: 522, y: 32, w: 470 } },
  buttons: { natural: [332, 224], desk: { x: 669, y: 36, w: 273 }, phone: { x: 32, y: 345.33, w: 470 } },
  checks: { natural: [332, 72], desk: { x: 379, y: 217.5, w: 274 }, phone: { x: 522, y: 430.67, w: 470 } },
  badges: { natural: [332, 55], desk: { x: 669, y: 232, w: 273 }, phone: { x: 522, y: 334.67, w: 470 } },
  segment: { natural: [206, 64], desk: { x: 49, y: 248, w: 169 } },
  search: { natural: [332, 152], desk: { x: 669, y: 289.5, w: 273 } },
};

function Panel({ name, label, children }: { name: keyof typeof PANELS; label: string; children: React.ReactNode }) {
  const { natural, desk, phone } = PANELS[name];
  const vars = {
    '--x': `${desk.x}px`,
    '--y': `${desk.y}px`,
    '--s': desk.w / natural[0],
    '--px': phone ? `${phone.x}px` : undefined,
    '--py': phone ? `${phone.y}px` : undefined,
    '--ps': phone ? phone.w / natural[0] : undefined,
    '--w': `${natural[0]}px`,
    '--h': `${natural[1]}px`,
  } as React.CSSProperties;
  return (
    <div role="group" aria-label={label} className={`lcs-panel lcs-panel--${name}${phone ? '' : ' lcs-panel--desk-only'}`} style={vars}>
      {children}
    </div>
  );
}

/** The three checkbox states, each still a working checkbox (the third starts part-checked), and
    three radios in one group (the third starts selected). */
function Checks() {
  const [mixed, setMixed] = React.useState(true);
  const [third, setThird] = React.useState(false);
  const [radio, setRadio] = React.useState('C');
  return (
    <>
      <Checkbox defaultChecked={false} aria-label="Checkbox, unchecked" />
      <Checkbox defaultChecked aria-label="Checkbox, checked" />
      <Checkbox
        checked={third}
        indeterminate={mixed}
        onChange={(v) => {
          setMixed(false);
          setThird(v);
        }}
        aria-label="Checkbox, part checked"
      />
      {/* Controlled as one group: each radio draws its own state, so picking one must clear the rest. */}
      {['A', 'B', 'C'].map((v) => (
        <RadioButton key={v} name="lcs-radio" value={v} checked={radio === v} onChange={(on) => on && setRadio(v)} aria-label={`Option ${v}`} />
      ))}
    </>
  );
}

function Segment() {
  const [value, setValue] = React.useState(0);
  return (
    <DesktopSegmentControl
      variant="view"
      segments={[{ label: 'Segment' }, { label: 'Segment' }]}
      value={value}
      onChange={setValue}
      aria-label="Segment control"
    />
  );
}

export default function LetaComponentSheet() {
  return (
    <div className="lcs-box">
      <div className="lcs-scene" data-theme="light">
        <Panel name="inputs" label="Input fields">
          <InputField variant="basic" showLabel={false} placeholder="Field Text" helperText="Helper text goes here" aria-label="Field Text" style={{ width: 292 }} />
          <InputField variant="basic" showLabel={false} placeholder="Field Text" defaultValue="Field Text" helperText="Helper text goes here" aria-label="Field Text, filled" style={{ width: 292 }} />
        </Panel>
        <Panel name="buttons" label="Buttons">
          <div className="lcs-row">
            <Button variant="primary" size="medium">Button</Button>
            <Button variant="primary" size="medium" iconOnly="Cancel" aria-label="Close" />
          </div>
          <div className="lcs-row">
            <Button variant="secondary" size="medium">Button</Button>
            <Button variant="secondary" size="medium" iconOnly="Cancel" aria-label="Close" />
          </div>
          <div className="lcs-row">
            <Button variant="ghost-error" size="medium">Button</Button>
            <Button variant="ghost-error" size="medium" iconOnly="Cancel" aria-label="Close" />
          </div>
        </Panel>
        <Panel name="checks" label="Checkboxes and radio buttons">
          <Checks />
        </Panel>
        <Panel name="badges" label="Delivery badges">
          <Badge color="primary" label="Scheduled" />
          <Badge color="caution" label="Pending" />
          <Badge color="success" label="Delivered" />
          <Badge color="secondary" label="Broadcasted" />
        </Panel>
        <Panel name="segment" label="Segment control">
          <Segment />
        </Panel>
        <Panel name="search" label="Search and filter">
          <div className="lcs-row">
            <MobileSearchInput placeholder="Search here..." aria-label="Search" />
            <Button platform="mobile" variant="secondary" size="medium" iconOnly="Filter" aria-label="Filter and sort" />
          </div>
          <div className="lcs-row">
            <MobileSearchInput placeholder="Search here..." aria-label="Search, with a filter on" />
            <Button platform="mobile" variant="secondary" size="medium" iconOnly="Filter" dot aria-label="Filter and sort, filter on" />
          </div>
        </Panel>
      </div>
    </div>
  );
}
