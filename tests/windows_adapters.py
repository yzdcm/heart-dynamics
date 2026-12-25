"""Enumerate Direct3D (DXGI) adapter names/LUIDs; read-only. LUIDs may change at reboot."""
import ctypes as c, sys, uuid, json
from ctypes import wintypes as w

def adapters():
    if sys.platform != "win32": raise RuntimeError("DXGI inventory is available on Windows only")
    class LUID(c.Structure):
        _fields_=[("LowPart",w.DWORD),("HighPart",w.LONG)]
    class Desc(c.Structure):
        _fields_=[("Description",w.WCHAR*128),("VendorId",w.UINT),("DeviceId",w.UINT),
            ("SubSysId",w.UINT),("Revision",w.UINT),("DedicatedVideoMemory",c.c_size_t),
            ("DedicatedSystemMemory",c.c_size_t),("SharedSystemMemory",c.c_size_t),("AdapterLuid",LUID),("Flags",w.UINT)]
    ptr=c.c_void_p;H=c.c_int32
    dxgi=c.WinDLL("dxgi");create=dxgi.CreateDXGIFactory1
    create.argtypes=[ptr,c.POINTER(ptr)];create.restype=H
    guid=(c.c_ubyte*16).from_buffer_copy(uuid.UUID("770aae78-f26f-4dba-a829-253c83d1b387").bytes_le)
    factory=ptr()
    if create(c.byref(guid),c.byref(factory))<0: raise OSError("CreateDXGIFactory1 failed")
    def method(p,index,ret,*args):
        table=c.cast(p,c.POINTER(c.POINTER(ptr))).contents
        return c.WINFUNCTYPE(ret,ptr,*args)(table[index])
    result=[]
    try:
        for index in range(64):
            a=ptr();hr=method(factory,12,H,w.UINT,c.POINTER(ptr))(factory,index,c.byref(a))
            if hr < 0:
                if hr & 0xffffffff != 0x887a0002: raise OSError("DXGI EnumAdapters1 failed: "+hex(hr & 0xffffffff))
                break
            try:
                d=Desc();hr=method(a,10,H,c.POINTER(Desc))(a,c.byref(d))
                if hr<0: raise OSError("DXGI GetDesc1 failed")
                result.append({"name":d.Description,"vendor":hex(d.VendorId),"device":hex(d.DeviceId),
                    "adapterLuid":f"{d.AdapterLuid.HighPart},{d.AdapterLuid.LowPart}",
                    "dedicatedMiB":d.DedicatedVideoMemory//1048576,"software":bool(d.Flags&2)})
            finally:method(a,2,w.ULONG)(a)
    finally:method(factory,2,w.ULONG)(factory)
    return result
if __name__=="__main__": print(json.dumps(adapters(),ensure_ascii=True,indent=2))
