export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('en-TZ', {
    style: 'currency',
    currency: 'TZS',
    minimumFractionDigits: 0,
  }).format(price);
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays === 0) return 'Today';
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays} days ago`;
  if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
  return date.toLocaleDateString();
};

export const generateWhatsAppLink = (
  phoneNumber: string,
  productName: string,
  productId: string
): string => {
  const message = `Hi! I'm interested in your product: ${productName} (ID: ${productId})`;
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}?text=${encodedMessage}`;
};

export const generateCallLink = (phoneNumber: string): string => {
  return `tel:${phoneNumber}`;
};

export const generateShareText = (productName: string, productId: string): string => {
  const url = `${window.location.origin}/product/${productId}`;
  return `Check out this product: ${productName}\n${url}`;
};

export const shareViaWhatsApp = (productName: string, productId: string): void => {
  const text = generateShareText(productName, productId);
  const encodedText = encodeURIComponent(text);
  window.open(`https://wa.me/?text=${encodedText}`, '_blank');
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    return false;
  }
};
