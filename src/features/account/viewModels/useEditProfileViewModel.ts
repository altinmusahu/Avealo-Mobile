import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { getMessages, useI18n } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { accountService, PROFILE_PHOTO_MAX_BYTES } from '@/services/account/accountService';
import type { UpdateProfileRequest } from '@/services/account/accountTypes';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useNotice } from '../components/Notice';
import { confirmAction, nameParts, validateProfile, type ProfileFieldErrors } from '../lib/accountLogic';

type Fields = { firstName: string; lastName: string; phoneNumber: string };

/** Uploaded photos live at this path; anything else (e.g. a Google avatar) can't be removed here. */
const UPLOADED_PHOTO = '/api/users/me/photo/';
/** Square side the photo is cropped and scaled to before upload (the server stores 512 px). */
const PHOTO_SIDE = 1024;

function photoError(err: unknown) {
  const t = getMessages().profile;
  if (err instanceof ApiError) {
    if (err.code === 'PHOTO_TOO_LARGE' || err.status === 413) return t.photoTooLarge;
    if (err.status === 403) return t.verifyForPhoto;
    return err.message;
  }
  return errorMessage(err);
}

export function useEditProfileViewModel() {
  const { user, updateUser } = useSession();
  const { t } = useI18n();
  const saved: Fields = user
    ? { ...nameParts(user), phoneNumber: user.phoneNumber ?? '' }
    : { firstName: '', lastName: '', phoneNumber: '' };
  const [draft, setDraft] = useState<Fields | null>(null);
  const [errors, setErrors] = useState<ProfileFieldErrors & { form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const { notice, show } = useNotice();

  const fields = draft ?? saved;
  const nameChanged =
    fields.firstName.trim() !== saved.firstName.trim() || fields.lastName.trim() !== saved.lastName.trim();
  const phoneChanged = fields.phoneNumber.trim() !== saved.phoneNumber.trim();

  function setField(field: keyof Fields, value: string) {
    setDraft({ ...fields, [field]: value });
    setErrors((prev) => ({ ...prev, [field]: undefined, form: undefined }));
  }

  async function save() {
    if (saving || (!nameChanged && !phoneChanged)) return;
    const local = validateProfile(fields, t);
    setErrors(local);
    if (Object.keys(local).length) return;

    const body: UpdateProfileRequest = {};
    if (nameChanged) body.nameParts = { firstName: fields.firstName.trim(), lastName: fields.lastName.trim() };
    if (phoneChanged) body.phoneNumber = fields.phoneNumber.trim() || null;

    setSaving(true);
    try {
      updateUser(await accountService.updateProfile(body));
      setDraft(null);
      show(t.profile.saved);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') {
        const fe = err.fieldErrors;
        setErrors({
          lastName: fe.nameParts?.[0],
          phoneNumber: fe.phoneNumber?.[0],
          form: fe.nameParts || fe.phoneNumber ? undefined : err.message,
        });
      } else {
        setErrors({ form: errorMessage(err) });
      }
    } finally {
      setSaving(false);
    }
  }

  async function changePhoto(source: 'library' | 'camera') {
    if (photoBusy || !user) return;
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          show(t.profile.cameraPermission, 'error');
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets[0]) return;

      setPhotoBusy(true);
      const asset = result.assets[0];

      // Square-crop (the web picker can't crop) and shrink, so it's well under 5 MB.
      const context = ImageManipulator.manipulate(asset.uri);
      const side = Math.min(asset.width, asset.height);
      if (side > 0 && asset.width !== asset.height) {
        context.crop({
          originX: Math.floor((asset.width - side) / 2),
          originY: Math.floor((asset.height - side) / 2),
          width: side,
          height: side,
        });
      }
      if (side > PHOTO_SIDE || side === 0) context.resize({ width: PHOTO_SIDE, height: PHOTO_SIDE });
      const image = await context.renderAsync();
      const output = await image.saveAsync({ compress: 0.82, format: SaveFormat.JPEG });

      const blob = await (await fetch(output.uri)).blob();
      if (blob.size > PROFILE_PHOTO_MAX_BYTES) {
        show(t.profile.photoTooLarge, 'error');
        return;
      }
      const { image: url } = await accountService.uploadPhoto(blob, 'image/jpeg');
      updateUser({ ...user, image: url });
      show(t.profile.photoUpdated);
    } catch (err) {
      show(photoError(err), 'error');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto() {
    if (photoBusy || !user) return;
    const ok = await confirmAction({
      title: t.profile.removePhotoTitle,
      message: t.profile.removePhotoMessage,
      confirmLabel: t.profile.remove,
      destructive: true,
    });
    if (!ok) return;
    setPhotoBusy(true);
    try {
      await accountService.removePhoto();
      updateUser({ ...user, image: null });
      show(t.profile.photoRemoved);
    } catch (err) {
      show(photoError(err), 'error');
    } finally {
      setPhotoBusy(false);
    }
  }

  return {
    user,
    fields,
    errors,
    saving,
    dirty: nameChanged || phoneChanged,
    photoBusy,
    canRemovePhoto: Boolean(user?.image?.startsWith(UPLOADED_PHOTO)),
    notice,
    setFirstName: (value: string) => setField('firstName', value),
    setLastName: (value: string) => setField('lastName', value),
    setPhoneNumber: (value: string) => setField('phoneNumber', value),
    discard: () => {
      setDraft(null);
      setErrors({});
    },
    save,
    choosePhoto: () => changePhoto('library'),
    takePhoto: () => changePhoto('camera'),
    removePhoto,
  };
}
