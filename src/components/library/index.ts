/** v1.4.6 shared design-library components (00-design-library.md §4). Feature screens compose these + ui.tsx. */
export { StageChip } from './StageChip';
export { AgeingPill } from './AgeingPill';
export { BlockerCaption } from './BlockerCaption';
export { Timeline, TimelineRow, type TimelineItem, type TimelineState } from './Timeline';
export { SearchBar } from './SearchBar';
export { HomeSummaryCard, type SummaryLine } from './HomeSummaryCard';
export { InFlightRow, type InFlightRowModel } from './InFlightRow';
export { AlertCard } from './AlertCard';
export { QuerySheet, QUERY_NOTE_MAX, type QueryReason } from './QuerySheet';
export { PreferenceSwitch } from './PreferenceSwitch';
export { ConsentCheckbox } from './ConsentCheckbox';
export { BellBadge } from './BellBadge';
export { StatementSummaryCard, type StatementFigure } from './StatementSummaryCard';
export { PayoutLineRow, type PayoutLineRowModel, type PayoutLineStatus } from './PayoutLineRow';
export { VoiceAnswerCard } from './VoiceAnswerCard';
export { ClarifySheet } from './ClarifySheet';
export { FileStatusSheet } from './FileStatusSheet';
/* v1.5.0 video suite (design library §7) — feature 4 offer creatives; reused by features 7 and 12. */
export { BrandLockup, FrameText, OemPlate } from './BrandLockup';
export { DisclosureStrip } from './DisclosureStrip';
export { CreativeFrame, VIDEO_SCENES, scenesFor, sceneAt, type Scene } from './CreativeFrame';
export { VisualPicker, VISUAL_ICON } from './VisualPicker';
export { MarketingTextField, UnderlinedText } from './MarketingTextField';
export { PromptComposer, type ComposerState } from './PromptComposer';
export { BrandPicker } from './BrandPicker';
export { HeroVehiclePair, VehicleThumb } from './HeroVehiclePair';
export { VehiclePicker } from './VehiclePicker';
export { TemplateGallery } from './TemplateGallery';
export { OfferBadgeField } from './OfferBadgeField';
export { CreativeCard } from './CreativeCard';
export { MyCreativesList } from './MyCreativesList';
export { VideoActionBar } from './VideoActionBar';
export { InstagramPublishSheet } from './InstagramPublishSheet';
export { InstagramConnectRow } from './InstagramConnectRow';
export { PrintExportSheet } from './PrintExportSheet';
export { ConsentPill } from './ConsentPill';
export { LeadRow } from './LeadRow';
export { LeadSheet, type LeadSheetRow } from './LeadSheet';
export { ConsentRequestSheet } from './ConsentRequestSheet';
/* v1.5.0 Feature 12 (delivery celebration videos): the class C delivery template + its player chrome, consent at OTP,
   name control, live photo. Shares feature 4's BrandLockup, DisclosureStrip, CreativeCard, MyCreativesList,
   VideoActionBar, InstagramPublishSheet and PrintExportSheet (above). */
export { DeliveryFrame, DeliveryVideoFrame, VideoPlayer, deliverySceneAt, heroTemplateFor, VIDEO_SEC, type ConsentChip, type CreativeProps, type CreativeAspect, type CreativeScene, type LockupDealer } from './VideoPlayer';
export { HeroDeliveryFrame, type HeroFrameProps } from './HeroDeliveryFrame';
export { PrerenderedVideoFrame } from './PrerenderedVideoFrame';
export { ConsentAtOtp } from './ConsentAtOtp';
export { CustomerNameControl } from './CustomerNameControl';
export { LivePhotoCapture, type CapturedPhoto, type CaptureVoice } from './LivePhotoCapture';
/* v1.5.0 Feature 7 (festive videos): its own preview and Ready card. Shares feature 4's BrandLockup, DisclosureStrip,
   MarketingTextField, HeroVehiclePair, VehiclePicker, CreativeCard and PrintExportSheet (above). */
export { FestiveReadyCard } from './FestiveReadyCard';
export { CreativePreview, BG_COLOR } from './CreativePreview';
