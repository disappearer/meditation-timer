import { useRef, useState, type ComponentRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { findByName, matchingPreset } from "@/core/presets";
import { deletePreset, renamePreset, savePreset, usePresets, type Preset } from "@/data/presets";
import { Button, IconButton, RadioRow } from "@/ui/controls";
import { Dialog, Sheet } from "@/ui/overlays";
import { color, space, type } from "@/ui/theme";

import { replaceSetup, useSetup } from "./store";

/** Android ignores a request for the keyboard until the dialog's window has focus. */
const KEYBOARD_DELAY_MS = 150;

type Task = { kind: "save" } | { kind: "rename"; preset: Preset } | { kind: "delete"; preset: Preset };

/** Load, save, rename and delete presets. Loading one closes the sheet, ready to start. */
export function PresetsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const presets = usePresets();
  const setup = useSetup();
  const current = matchingPreset(presets, setup);
  const [task, setTask] = useState<Task | null>(null);
  const done = () => setTask(null);

  return (
    <>
      <Sheet visible={visible} onClose={onClose} title="Presets">
        {presets.length === 0 && (
          <Text style={[type.bodySmall, styles.empty]}>
            No presets yet. Save the current setup under a name to load it again later.
          </Text>
        )}
        {presets.map((preset) => (
          <RadioRow
            key={preset.id}
            label={preset.name}
            selected={preset.id === current?.id}
            onPress={() => {
              replaceSetup(preset.setup);
              onClose();
            }}
            trailing={
              <>
                <IconButton
                  icon="pencil-outline"
                  label={`Rename ${preset.name}`}
                  tint={color.textDim}
                  onPress={() => setTask({ kind: "rename", preset })}
                />
                <IconButton
                  icon="delete-outline"
                  label={`Delete ${preset.name}`}
                  tint={color.textDim}
                  onPress={() => setTask({ kind: "delete", preset })}
                />
              </>
            }
          />
        ))}
        <View style={styles.save}>
          <Button label="Save current setup" icon="plus" variant="tonal" onPress={() => setTask({ kind: "save" })} />
        </View>
      </Sheet>

      {task?.kind === "save" && (
        <NameDialog
          title="Save current setup"
          presets={presets}
          onDone={done}
          onSubmit={(name, existing) => savePreset(name, setup, existing?.id)}
        />
      )}
      {task?.kind === "rename" && (
        <NameDialog
          title="Rename preset"
          presets={presets}
          renaming={task.preset}
          onDone={done}
          onSubmit={(name) => renamePreset(task.preset.id, name)}
        />
      )}
      {task?.kind === "delete" && (
        <Dialog
          visible
          onDismiss={done}
          title={`Delete “${task.preset.name}”?`}
          body="The current setup and your saved sessions stay as they are."
          actions={
            <>
              <Button label="Keep it" onPress={done} />
              <Button
                label="Delete"
                variant="outlined"
                onPress={() => {
                  deletePreset(task.preset.id);
                  done();
                }}
              />
            </>
          }
        />
      )}
    </>
  );
}

/** Asks for a preset name. Saving under a name in use replaces that preset; renaming to one is refused. */
function NameDialog({
  title,
  presets,
  renaming,
  onSubmit,
  onDone,
}: {
  title: string;
  presets: Preset[];
  renaming?: Preset;
  onSubmit: (name: string, existing?: Preset) => void;
  onDone: () => void;
}) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [name, setName] = useState(renaming?.name ?? "");
  const existing = findByName(presets, name, renaming?.id);
  const blocked = name.trim() === "" || (renaming !== undefined && existing !== undefined);
  const submit = () => {
    if (blocked) return;
    onSubmit(name.trim(), existing);
    onDone();
  };
  const note = !existing
    ? " "
    : renaming
      ? `“${existing.name}” already exists. Choose another name.`
      : `“${existing.name}” already exists. Saving replaces it.`;

  return (
    <Dialog
      visible
      onDismiss={onDone}
      onShow={() => setTimeout(() => input.current?.focus(), KEYBOARD_DELAY_MS)}
      title={title}
      actions={
        <>
          <Button label={existing && !renaming ? "Replace" : "Save"} disabled={blocked} onPress={submit} />
          <Button label="Cancel" variant="outlined" onPress={onDone} />
        </>
      }
    >
      <TextInput
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        ref={input}
        selectTextOnFocus
        maxLength={40}
        autoCapitalize="sentences"
        returnKeyType="done"
        placeholder="Name, e.g. Morning"
        placeholderTextColor={color.textDim}
        selectionColor={color.patina}
        cursorColor={color.patina}
        keyboardAppearance="dark"
        accessibilityLabel="Preset name"
        style={[type.body, styles.input]}
      />
      <Text style={[type.bodySmall, styles.note]} accessibilityLiveRegion="polite">
        {note}
      </Text>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  empty: { color: color.textDim, paddingHorizontal: space.lg, paddingBottom: space.sm, lineHeight: 20 },
  save: { paddingHorizontal: space.lg, paddingTop: space.md },
  input: {
    color: color.text,
    minHeight: 56,
    marginTop: space.lg,
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderColor: color.textDim,
    borderRadius: 8,
  },
  note: { color: color.textDim, marginTop: space.sm },
});
