import type { ReactNode } from "react";

export type BilgiKodu = "sozlesme" | "kvkk" | "yardim" | "destek";

function Uyari({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-200">
      {children}
    </p>
  );
}

function Madde({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-slate-900">{baslik}</h4>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">{children}</p>
    </div>
  );
}

const ORNEK = "Örnek metin: Bu içerik projenin demo sürümü için hazırlanmıştır, hukuki bağlayıcılığı yoktur. Yayına almadan önce bir hukukçu tarafından hazırlanan metinle değiştirilmelidir.";

export const BILGI: Record<BilgiKodu, { baslik: string; icerik: ReactNode }> = {
  sozlesme: {
    baslik: "Bireysel Hesap Sözleşmesi",
    icerik: (
      <>
        <Uyari>{ORNEK}</Uyari>
        <Madde baslik="1. Hesap">
          Hesap bilgilerinizin doğruluğundan ve şifrenizin gizliliğinden siz sorumlusunuz.
        </Madde>
        <Madde baslik="2. İlanlar">
          İlanlarda yer alan bilgilerin doğruluğundan ilan sahibi sorumludur. İlan sahibi, yayınladığı bilgilerin
          güncel ve doğru olmasını sağlar.
        </Madde>
        <Madde baslik="3. Ön değerlendirme">
          TapuCepte&apos;nin sunduğu emsal ve risk analizleri bilgilendirme amaçlı ön değerlendirmedir. Yatırım
          tavsiyesi, hukuki görüş ya da resmi değerleme raporu yerine geçmez.
        </Madde>
        <Madde baslik="4. Hesabın kapatılması">
          Kurallara aykırı ilan veya kullanım tespit edilirse ilgili ilan ya da hesap kaldırılabilir.
        </Madde>
      </>
    ),
  },
  kvkk: {
    baslik: "KVKK Aydınlatma Metni",
    icerik: (
      <>
        <Uyari>{ORNEK} Veri sorumlusu bilgileri yayına almadan önce doldurulmalıdır.</Uyari>
        <Madde baslik="İşlenen veriler">
          Ad soyad, e-posta, telefon ve ilan verirken girdiğiniz bilgiler (konum, ada/parsel, fiyat, fotoğraf,
          açıklama).
        </Madde>
        <Madde baslik="Amaç">Hesap yönetimi, ilan yayınlama ve alıcıların sizinle iletişime geçebilmesi.</Madde>
        <Madde baslik="Nerede saklanır?">
          Bu demo sürümde hesap bilgileriniz yalnızca tarayıcınızda saklanır. İlan verirken girdiğiniz bilgiler
          (ad ve telefon dahil) ilanla birlikte sunucuda saklanır ve ilan sayfasında herkese açık görünür.
        </Madde>
        <Madde baslik="Haklarınız">
          6698 sayılı Kişisel Verilerin Korunması Kanunu&apos;nun 11. maddesi kapsamında verilerinize erişme,
          düzeltme ve silme gibi haklara sahipsiniz.
        </Madde>
      </>
    ),
  },
  yardim: {
    baslik: "TapuCepte Yardım Merkezi",
    icerik: (
      <>
        <Uyari>Demo sürümde canlı bir yardım merkezi yoktur; aşağıdaki sıkça sorulan sorular örnektir.</Uyari>
        <Madde baslik="Hesap nasıl açılır?">
          Giriş ekranında Hesap aç düğmesine basın, e-postanızı yazın ve bilgilerinizi tamamlayın.
        </Madde>
        <Madde baslik="İlan vermek için hesap şart mı?">
          Evet. İlan ver düğmesi yalnızca giriş yapmış kullanıcılara görünür.
        </Madde>
        <Madde baslik="İlanımı nasıl düzenler veya kaldırırım?">
          İlan kartındaki butonları kullanın. İlan verirken belirlediğiniz yönetim şifresi gerekir.
        </Madde>
        <Madde baslik="Parsel doğrulama ne işe yarar?">
          Ada ve parseli TKGM kaydıyla karşılaştırır, tapu alanını ve niteliğini ilanla kıyaslar.
        </Madde>
      </>
    ),
  },
  destek: {
    baslik: "7/24 Destek Hattı",
    icerik: (
      <Uyari>
        Demo sürümde canlı destek hattı tanımlı değildir. Yayına alırken bu alana destek telefonu, e-posta adresi ve
        gerçek çalışma saatleri eklenmelidir.
      </Uyari>
    ),
  },
};
