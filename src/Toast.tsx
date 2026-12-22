import React from 'react';
import { LoggerProvider } from './context/logger-context';
import type { ToastRef, ToastProps, ToastShowParams } from './types';
import ToastComponent from './ToastComponent';
import { useToast } from './hook';

const ToastRoot = React.forwardRef<ToastRef, ToastProps>((props, ref) => {
  const { config, ...defaultOptions } = props;
  const { isVisible, options, data, show, hide } = useToast({ defaultOptions });

  React.useImperativeHandle(ref, () => ({
    show,
    hide,
  }));

  return (
    <ToastComponent
      isVisible={isVisible}
      config={config}
      options={options}
      data={data}
      show={show}
      hide={hide}
    />
  );
});

type ToastRefObj = {
  current: ToastRef | null;
};

let refs: ToastRefObj[] = [];

/**
 * Registers a Toast instance in mount order.
 * @param newRef
 */
function addNewRef(newRef: ToastRefObj) {
  refs.push(newRef);
}

/**
 * Unregisters a Toast instance by its stable ref.
 * @param oldRef
 */
function removeOldRef(oldRef: ToastRefObj) {
  refs = refs.filter((r) => r !== oldRef);
}

/**
 * Get the active Toast instance `ref` by priority.
 */
function getRef(): ToastRef | null {
  const reverseRefs = [...refs].reverse();
  const activeRef = reverseRefs.find((r) => r.current !== null);
  if (!activeRef) {
    return null;
  }
  return activeRef.current;
}

export function Toast(props: ToastProps): React.ReactElement {
  const toastRef = React.useRef<ToastRef | null>(null);

  React.useLayoutEffect(() => {
    // Updating the imperative handle must not change the instance's priority.
    addNewRef(toastRef);
    return () => removeOldRef(toastRef);
  }, []);

  return (
    <LoggerProvider enableLogs={false}>
      <ToastRoot ref={toastRef} {...props} />
    </LoggerProvider>
  );
}

Toast.show = (p: ToastShowParams) => {
  getRef()?.show(p);
};

Toast.success = (
  text: string = '',
  options?: Omit<ToastShowParams, 'type' | 'text'>
) => {
  getRef()?.show({
    type: 'success',
    text,
    ...options,
  });
};

Toast.error = (
  text: string = '',
  options?: Omit<ToastShowParams, 'type' | 'text'>
) => {
  getRef()?.show({
    type: 'error',
    text,
    ...options,
  });
};

Toast.hide = () => {
  getRef()?.hide();
};
