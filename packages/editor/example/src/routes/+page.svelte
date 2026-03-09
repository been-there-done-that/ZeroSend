<script lang="ts">
  import { Editor } from '@zerosend/editor';

  let jsonOutput = $state('');

  function handleUpdate(editor: any) {
    jsonOutput = JSON.stringify(editor.getJSON(), null, 2);
  }
</script>

<div style="max-width: 700px; margin: 2rem auto; font-family: system-ui, sans-serif;">
  <h1 style="font-size: 1.5rem; font-weight: 600; margin-bottom: 1rem;">
    ZeroSend Editor — Playground
  </h1>

  <Editor onUpdate={handleUpdate} />

  <details style="margin-top: 2rem;">
    <summary style="cursor: pointer; font-size: 0.875rem; color: #666;">
      JSON Output
    </summary>
    <pre
      style="margin-top: 0.5rem; padding: 1rem; background: #f5f5f5; border-radius: 8px; font-size: 0.75rem; overflow-x: auto; max-height: 400px;"
    >{jsonOutput}</pre>
  </details>
</div>
