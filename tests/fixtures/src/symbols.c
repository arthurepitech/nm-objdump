/* One symbol of each kind, so that every nm type letter appears. */

int data_global = 42;                       /* D */
static int data_local = 7;                  /* d */
int bss_global;                             /* B */
static int bss_local;                       /* b */
const int rodata_global = 1;                /* R */
static const char rodata_local[] = "ro";    /* r */
__thread int tls_global = 5;                /* D (.tdata) */
int common_symbol __attribute__((common));  /* C */

extern int undefined_function(void);        /* U */
extern void weak_undefined(void) __attribute__((weak));  /* w */
extern int weak_undefined_object __attribute__((weak));  /* v */
int weak_object __attribute__((weak)) = 3;  /* V */

__attribute__((weak)) int weak_function(void)  /* W */
{
    return 1;
}

static int text_local(void)                 /* t */
{
    return data_local + bss_local + rodata_local[0];
}

static int (*resolve_ifunc(void))(void)
{
    return text_local;
}

int indirect_function(void) __attribute__((ifunc("resolve_ifunc")));  /* i */

__asm__(".globl absolute_symbol\n.set absolute_symbol, 0x1234");     /* A */

int text_global(void)                       /* T */
{
    if (weak_undefined)
        weak_undefined();
    return undefined_function() + text_local() + tls_global
        + (&weak_undefined_object != 0);
}
