import React from 'react';
import { Button } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Toast from '../index';

jest.mock('../ToastComponent', () => ({
  __esModule: true,
  default: () => null,
}));

type DialogLayerProps = {
  name: string;
  onShow: () => void;
  onHide?: () => void;
  children?: React.ReactNode;
};

function DialogLayer({ name, onShow, onHide, children }: DialogLayerProps) {
  const [visible, setVisible] = React.useState(false);

  return (
    <>
      <Button title={`Open ${name}`} onPress={() => setVisible(true)} />
      {visible && (
        <>
          <Button title={`Close ${name}`} onPress={() => setVisible(false)} />
          {children}
          <Toast autoHide={false} onShow={onShow} onHide={onHide} />
        </>
      )}
    </>
  );
}

type ToastLayersProps = {
  onPageShow: () => void;
  onDialogShow: () => void;
  onNestedShow?: () => void;
  onNestedHide?: () => void;
};

function ToastLayers({
  onPageShow,
  onDialogShow,
  onNestedShow,
  onNestedHide,
}: ToastLayersProps) {
  return (
    <>
      <DialogLayer name="dialog" onShow={onDialogShow}>
        {onNestedShow && (
          <DialogLayer
            name="nested dialog"
            onShow={onNestedShow}
            onHide={onNestedHide}
          />
        )}
      </DialogLayer>
      <Toast autoHide={false} onShow={onPageShow} />
    </>
  );
}

it('keeps an open dialog as the active Toast after both layers rerender', () => {
  const onPageShow = jest.fn();
  const onDialogShow = jest.fn();
  const onUpdatedDialogShow = jest.fn();
  const { rerender } = render(
    <ToastLayers onPageShow={onPageShow} onDialogShow={onDialogShow} />
  );

  act(() => Toast.show({ text: 'Page' }));
  expect(onPageShow).toHaveBeenCalledTimes(1);

  fireEvent.press(screen.getByText('Open dialog'));
  act(() => Toast.show({ text: 'Dialog' }));
  expect(onDialogShow).toHaveBeenCalledTimes(1);

  rerender(
    <ToastLayers onPageShow={onPageShow} onDialogShow={onUpdatedDialogShow} />
  );
  act(() => Toast.show({ text: 'After report' }));

  expect(onUpdatedDialogShow).toHaveBeenCalledTimes(1);
  expect(onDialogShow).toHaveBeenCalledTimes(1);
  expect(onPageShow).toHaveBeenCalledTimes(1);
});

it('routes static methods to the latest mounted layer and cleans up on unmount', () => {
  const callbacks = {
    onPageShow: jest.fn(),
    onDialogShow: jest.fn(),
    onNestedShow: jest.fn(),
    onNestedHide: jest.fn(),
  };
  const { rerender, unmount } = render(
    <React.StrictMode>
      <ToastLayers {...callbacks} />
    </React.StrictMode>
  );

  fireEvent.press(screen.getByText('Open dialog'));
  fireEvent.press(screen.getByText('Open nested dialog'));

  rerender(
    <React.StrictMode>
      <ToastLayers {...callbacks} />
    </React.StrictMode>
  );

  act(() => Toast.success('Nested success'));
  act(() => Toast.error('Nested error'));
  act(() => Toast.hide());
  expect(callbacks.onNestedShow).toHaveBeenCalledTimes(2);
  expect(callbacks.onNestedHide).toHaveBeenCalledTimes(1);
  expect(callbacks.onDialogShow).not.toHaveBeenCalled();
  expect(callbacks.onPageShow).not.toHaveBeenCalled();

  fireEvent.press(screen.getByText('Close nested dialog'));
  act(() => Toast.show({ text: 'Dialog again' }));
  expect(callbacks.onDialogShow).toHaveBeenCalledTimes(1);

  fireEvent.press(screen.getByText('Close dialog'));
  act(() => Toast.show({ text: 'Page again' }));
  expect(callbacks.onPageShow).toHaveBeenCalledTimes(1);

  unmount();
  const onUnmountedShow = jest.fn();
  act(() => Toast.show({ text: 'No active host', onShow: onUnmountedShow }));
  expect(onUnmountedShow).not.toHaveBeenCalled();
});
