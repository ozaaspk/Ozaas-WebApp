import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { CustomerReview } from '../types/store';
import { trackClick } from '../utils/analytics';
import { compressReviewPhotoFile } from '../utils/formatters';
import { sanitizeUserText } from '../utils/security';

interface ReviewComposerModalProps {
  isOpen: boolean;
  initialProductId?: string;
  onClose: () => void;
  onSubmitted?: (review: CustomerReview) => void;
}

export const ReviewComposerModal: React.FC<ReviewComposerModalProps> = ({
  isOpen,
  initialProductId,
  onClose,
  onSubmitted,
}) => {
  const { products, customerLocation, submitProductReview } = useStore();
  const { user, profile } = useAuth();

  const [selectedProductId, setSelectedProductId] = useState(
    initialProductId || products[0]?.id || ''
  );
  const [rating, setRating] = useState(5);
  const [reviewerName, setReviewerName] = useState('');
  const [location, setLocation] = useState('');
  const [orderId, setOrderId] = useState('');
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmittedSuccess(false);
    setErrorMsg('');
    setRating(5);
    setComment('');
    setPhotos([]);
    setOrderId('');
    if (initialProductId) {
      setSelectedProductId(initialProductId);
    } else if (!selectedProductId && products[0]?.id) {
      setSelectedProductId(products[0].id);
    }
    if (!reviewerName && (profile?.displayName || user?.displayName)) {
      setReviewerName((profile?.displayName || user?.displayName || '').trim());
    }
    if (!location && customerLocation?.confirmed) {
      setLocation(customerLocation.areaLabel);
    }
  }, [
    isOpen,
    initialProductId,
    products,
    profile?.displayName,
    user?.displayName,
    customerLocation,
    selectedProductId,
    reviewerName,
    location,
  ]);

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const remainingSlots = 3 - photos.length;
    if (remainingSlots <= 0) {
      setErrorMsg('You can attach up to 3 customer unboxing photos.');
      return;
    }

    setErrorMsg('');
    setPhotoUploading(true);
    try {
      const toProcess = fileList.slice(0, remainingSlots);
      const compressed: string[] = [];
      for (const file of toProcess) {
        const dataUrl = await compressReviewPhotoFile(file);
        compressed.push(dataUrl);
      }
      setPhotos((prev) => [...prev, ...compressed].slice(0, 3));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not read selected photo. Please use JPG, PNG, or WEBP.'
      );
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const matched = products.find((p) => p.id === selectedProductId);
    if (!matched) {
      setErrorMsg('Please select the Thermex product you are reviewing.');
      return;
    }

    const cleanName = sanitizeUserText(reviewerName, 70);
    const cleanLocation = sanitizeUserText(location, 100) || 'Pakistan';
    const cleanComment = sanitizeUserText(comment, 900);
    const cleanOrderId = sanitizeUserText(orderId, 24);

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (cleanComment.length < 8) {
      setErrorMsg('Please share a brief review (at least 8 characters).');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const created = await submitProductReview({
        productId: matched.id,
        productTitle: matched.title,
        reviewerName: cleanName,
        location: cleanLocation,
        rating,
        comment: cleanComment,
        photos,
        ...(cleanOrderId ? { orderId: cleanOrderId } : {}),
      });
      trackClick(`review_submitted:${matched.id}`);
      setSubmittedSuccess(true);
      onSubmitted?.(created);
      window.setTimeout(() => {
        onClose();
      }, 1100);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to publish review right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Write a Verified Customer Review"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        />

        <motion.div
          initial={{ y: 32, opacity: 0.7 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 32, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl sm:rounded-3xl"
        >
          <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Camera className="h-4.5 w-4.5 text-[#E05A36] dark:text-[#F59E0B]" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                Write a Product Review &amp; Upload Photos
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close review form"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {submittedSuccess ? (
            <div className="p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h4 className="font-display mt-3 text-xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Thank You! Your Review is Live
              </h4>
              <p className="mt-1 text-sm text-gray-600 dark:text-[#FAF9F6]/75">
                Your verified feedback and uploaded photos help shoppers across
                Pakistan and worldwide.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              {errorMsg && (
                <p className="rounded-xl border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
                  {errorMsg}
                </p>
              )}

              <div>
                <label
                  htmlFor="rev-product"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  Thermex Product *
                </label>
                <select
                  id="rev-product"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 text-xs sm:text-sm font-medium text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                  Overall Star Rating *
                </span>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const active = starValue <= rating;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        onClick={() => setRating(starValue)}
                        aria-label={`Rate ${starValue} out of 5 stars`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] transition active:scale-90 hover:border-[#F59E0B]"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'text-gray-300 dark:text-white/25'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="font-mono-num ml-2 text-xs font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                    {rating}.0 / 5.0
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rev-name"
                    className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                  >
                    Your Name *
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    required
                    maxLength={70}
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="e.g. Ayesha Siddiqui"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rev-location"
                    className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                  >
                    City &amp; Country *
                  </label>
                  <input
                    id="rev-location"
                    type="text"
                    required
                    maxLength={100}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. DHA Karachi, Pakistan"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rev-order-id"
                  className="flex items-center justify-between text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  <span>Order ID (Optional — unlocks Verified Buyer badge)</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                    <ShieldCheck className="h-3 w-3" />
                    e.g. OZ-2042
                  </span>
                </label>
                <input
                  id="rev-order-id"
                  type="text"
                  maxLength={24}
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value.toUpperCase())}
                  placeholder="OZ-XXXX (leave blank if gift)"
                  className="font-mono-num mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 text-xs sm:text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="rev-comment"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  Your Experience &amp; Thermal Performance Feedback *
                </label>
                <textarea
                  id="rev-comment"
                  required
                  rows={3}
                  maxLength={900}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell shoppers how heat/cold retention, packaging, finish quality, and delivery felt..."
                  className="mt-1 w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] p-3 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] focus:outline-none"
                />
              </div>

              {/* Photo Upload Zone */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    Upload Unboxing / Kitchen Photos (Up to 3)
                  </span>
                  <span className="font-mono-num text-[11px] text-gray-500 dark:text-[#FAF9F6]/60">
                    {photos.length} / 3 attached
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2.5">
                  {photos.map((photoSrc, idx) => (
                    <div
                      key={`${idx}-${photoSrc.slice(0, 24)}`}
                      className="relative h-20 w-20 overflow-hidden rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6]"
                    >
                      <img
                        src={photoSrc}
                        alt={`Uploaded review photo ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {photos.length < 3 && (
                    <label className="flex h-20 min-w-[140px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#0F3D3E]/35 dark:border-[#5EEAD4]/40 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 text-center text-[11px] font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:bg-[#0F3D3E]/5">
                      {photoUploading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-5 w-5" />
                      )}
                      <span>
                        {photoUploading ? 'Compressing...' : 'Add Photo(s)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        multiple
                        disabled={photoUploading}
                        onChange={handlePhotoFiles}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || photoUploading}
                className="min-h-[46px] w-full flex items-center justify-center gap-2 rounded-xl bg-terracotta-cta px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Publishing Review...</span>
                  </>
                ) : (
                  <span>Submit Verified Review</span>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
