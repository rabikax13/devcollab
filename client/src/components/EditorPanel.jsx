import React, { useRef, useEffect, useCallback, useState } from 'react';
import Editor from '@monaco-editor/react';
import styles from './EditorPanel.module.css';

const MONACO_THEME = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '5c6370', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'c678dd' },
    { token: 'string', foreground: '98c379' },
    { token: 'number', foreground: 'd19a66' },
    { token: 'type', foreground: 'e5c07b' },
    { token: 'function', foreground: '61afef' },
    { token: 'variable', foreground: 'e06c75' },
  ],
  colors: {
    'editor.background': '#0a0a0f',
    'editor.foreground': '#e8e8f0',
    'editor.lineHighlightBackground': '#1a1a24',
    'editor.selectionBackground': '#3d3d5580',
    'editor.inactiveSelectionBackground': '#2a2a3a50',
    'editorLineNumber.foreground': '#3d3d55',
    'editorLineNumber.activeForeground': '#7c6af7',
    'editorCursor.foreground': '#7c6af7',
    'editor.selectionHighlightBackground': '#2a2a3a60',
    'editorGutter.background': '#0a0a0f',
    'editorWidget.background': '#13131c',
    'editorWidget.border': '#2a2a3a',
    'input.background': '#1a1a24',
    'input.border': '#2a2a3a',
    'focusBorder': '#7c6af7',
    'scrollbarSlider.background': '#2a2a3a80',
    'scrollbarSlider.hoverBackground': '#3d3d5580',
  },
};

const LANG_MAP = {
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
  cpp: 'cpp',
  java: 'java',
};

export default function EditorPanel({ roomId, language, initialCode, currentUser, emit, on }) {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const isRemoteChange = useRef(false);
  const decorationsRef = useRef({});
  const [isEditorReady, setIsEditorReady] = useState(false);

  const handleEditorMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Register custom theme
    monaco.editor.defineTheme('devcollab', MONACO_THEME);
    monaco.editor.setTheme('devcollab');

    setIsEditorReady(true);

    // Track cursor movements
    editor.onDidChangeCursorPosition((e) => {
      if (!isRemoteChange.current) {
        emit('editor:cursor-move', {
          roomId,
          cursor: {
            lineNumber: e.position.lineNumber,
            column: e.position.column,
          },
        });
      }
    });

    // Track selection changes
    editor.onDidChangeCursorSelection((e) => {
      if (!isRemoteChange.current) {
        emit('editor:selection-change', {
          roomId,
          selection: {
            startLineNumber: e.selection.startLineNumber,
            startColumn: e.selection.startColumn,
            endLineNumber: e.selection.endLineNumber,
            endColumn: e.selection.endColumn,
          },
        });
      }
    });

    // Handle code changes
    editor.onDidChangeModelContent((e) => {
      if (!isRemoteChange.current) {
        emit('editor:code-change', {
          roomId,
          code: editor.getValue(),
          delta: e.changes,
        });
      }
    });
  }, [emit, roomId]);

  // Handle remote code updates
  useEffect(() => {
    const unsub = on('editor:code-update', ({ code, from }) => {
      if (editorRef.current && code !== editorRef.current.getValue()) {
        isRemoteChange.current = true;
        const position = editorRef.current.getPosition();
        editorRef.current.setValue(code);
        if (position) editorRef.current.setPosition(position);
        isRemoteChange.current = false;
      }
    });
    return unsub;
  }, [on]);

  // Handle remote cursor updates (show colored cursors)
  useEffect(() => {
    const unsub = on('editor:cursor-update', ({ socketId, username, cursor, color }) => {
      if (!editorRef.current || !monacoRef.current) return;
      updateRemoteCursor(socketId, username, cursor, color);
    });
    return unsub;
  }, [on]);

  // Handle full sync
  useEffect(() => {
    const unsub = on('editor:full-sync', ({ code, language }) => {
      if (editorRef.current) {
        isRemoteChange.current = true;
        editorRef.current.setValue(code);
        isRemoteChange.current = false;
      }
    });
    return unsub;
  }, [on]);

  const updateRemoteCursor = (socketId, username, cursor, color) => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    // Remove old decoration for this user
    if (decorationsRef.current[socketId]) {
      decorationsRef.current[socketId].clear();
    }

    // Add cursor line decoration
    const newDecorations = editor.createDecorationsCollection([
      {
        range: new monaco.Range(
          cursor.lineNumber, cursor.column,
          cursor.lineNumber, cursor.column + 1
        ),
        options: {
          className: `remote-cursor-${socketId.slice(0, 6)}`,
          before: {
            content: username,
            inlineClassName: 'remote-cursor-label',
          },
          stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
        },
      },
    ]);

    decorationsRef.current[socketId] = newDecorations;

    // Inject dynamic CSS for this cursor color
    injectCursorStyle(socketId.slice(0, 6), color);
  };

  const injectedStyles = useRef(new Set());
  const injectCursorStyle = (id, color) => {
    if (injectedStyles.current.has(id)) return;
    injectedStyles.current.add(id);
    const style = document.createElement('style');
    style.textContent = `
      .remote-cursor-${id} {
        border-left: 2px solid ${color};
        position: relative;
      }
      .remote-cursor-${id}::before {
        background: ${color};
        color: #fff;
        font-size: 10px;
        padding: 1px 4px;
        border-radius: 2px;
        position: absolute;
        top: -18px;
        white-space: nowrap;
        z-index: 100;
      }
    `;
    document.head.appendChild(style);
  };

  return (
    <div className={styles.panel}>
      {!isEditorReady && (
        <div className={styles.editorLoading}>
          <div className={styles.spinner} />
        </div>
      )}
      <Editor
        height="100%"
        language={LANG_MAP[language] || 'javascript'}
        value={initialCode}
        theme="devcollab"
        onMount={handleEditorMount}
        options={{
          fontSize: 14,
          lineHeight: 22,
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          fontLigatures: true,
          minimap: { enabled: true, scale: 1 },
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          tabSize: 2,
          renderLineHighlight: 'gutter',
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
          formatOnPaste: true,
          formatOnType: false,
          padding: { top: 16, bottom: 16 },
          bracketPairColorization: { enabled: true },
          guides: { bracketPairs: true, indentation: true },
          suggestOnTriggerCharacters: true,
          quickSuggestions: { other: true, comments: false, strings: false },
          parameterHints: { enabled: true },
          overviewRulerBorder: false,
          renderValidationDecorations: 'on',
        }}
      />
    </div>
  );
}
