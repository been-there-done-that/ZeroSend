<script lang="ts">
  interface Props {
    value: string;
    isVariable?: boolean;
    placeholder?: string;
    oninput?: (value: string) => void;
    ontogglevariable?: (value: boolean) => void;
  }

  let {
    value = '',
    isVariable = false,
    placeholder = 'Button label',
    oninput,
    ontogglevariable,
  }: Props = $props();
</script>

<label class="zerosend-field zerosend-button-label-input" contenteditable="false">
  <span class="zerosend-field-label">Label</span>
  <div class="zerosend-inline-row">
    <input
      class="zerosend-input"
      type="text"
      value={value}
      placeholder={placeholder}
      oninput={(event) => oninput?.((event.currentTarget as HTMLInputElement).value)}
    />
    <label class="zerosend-checkbox">
      <input
        type="checkbox"
        checked={isVariable}
        onchange={(event) =>
          ontogglevariable?.((event.currentTarget as HTMLInputElement).checked)}
      />
      <span>Variable</span>
    </label>
  </div>
</label>
