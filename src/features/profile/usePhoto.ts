import { useState } from 'react';
import { Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useToast } from '../../design';

/** The picture that leaves the phone: a square, at most 640 px, JPEG. */
const SIDE = 640;
/* A sheet must finish closing before the system picker can be presented over the screen. */
const afterSheet = () => new Promise((r) => setTimeout(r, 450));

async function squareJpeg(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  const side = Math.min(asset.width, asset.height);
  const work = ImageManipulator.manipulate(asset.uri);
  work.crop({ originX: Math.floor((asset.width - side) / 2), originY: Math.floor((asset.height - side) / 2), width: side, height: side });
  if (side > SIDE) work.resize({ width: SIDE, height: SIDE });
  const out = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  return `data:image/jpeg;base64,${out.base64}`;
}

/** The member's own photo: take one, choose one, remove it. The server checks and stores it. */
export function usePhoto() {
  const { lang, me, setMe } = useApp();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [noCamera, setNoCamera] = useState(false);

  const send = async (body: { data?: string; clear?: boolean }, done: string) => {
    const r = await client.setPhoto(body);
    setMe(r.me);
    toast(t(lang, done));
  };

  const pick = async (from: 'camera' | 'library') => {
    if (busy) return;
    await afterSheet();
    try {
      if (from === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return setNoCamera(true);
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 };
      const result = from === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets?.[0]) return;
      setBusy(true);
      await send({ data: await squareJpeg(result.assets[0]) }, 'phSaved');
    } catch (e) {
      // A server answer has a code; anything else is the phone failing to open the picture.
      toast((e as { status?: number }).status !== undefined ? errText(lang, e) : t(lang, 'err_bad_image'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await send({ clear: true }, 'phRemoved');
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return {
    /** An older server does not send `photo`: then there is nothing to offer. */
    supported: typeof me?.photo === 'string',
    photo: (me?.photo as string) || '',
    busy,
    pick,
    remove,
    noCamera,
    closeNoCamera: () => setNoCamera(false),
    openSettings: () => {
      setNoCamera(false);
      Linking.openSettings();
    },
  };
}
